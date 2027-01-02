#!/usr/bin/env node
/**
 * Record an animated walkthrough of the seeded Website Refresh demo and encode it
 * as docs/screenshots/demo.gif.
 *
 * Usage:
 *   npm run screenshots:demo
 *
 * Environment:
 *   BASE_URL              Server to capture (default http://127.0.0.1:3400).
 *                         If nothing is listening there, the script provisions a
 *                         temporary database with migrations + demo seed and starts
 *                         `next start` on that port (requires `npm run build`).
 *   DEMO_NO_SERVER=1      Never start a server; require an already-running one.
 *   SHOWCASE_EMAIL        Login email (default SEED_OWNER_EMAIL or owner@graven.dev).
 *   SHOWCASE_PASSWORD     Login password (default SEED_OWNER_PASSWORD or password123).
 *   SHOWCASE_PROJECT      Project name (default "Website Refresh").
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = path.join(projectRoot, "docs", "screenshots", "demo.gif");

const CAPTURE_WIDTH = 1280;
const CAPTURE_HEIGHT = 800;
const GIF_WIDTH = 960;
const GIF_FPS = 12;
const GIF_MAX_COLORS = 128;
const MAX_BYTES = 4_000_000;

const baseUrl = (process.env.BASE_URL ?? "http://127.0.0.1:3400").replace(/\/+$/, "");
const email = (process.env.SHOWCASE_EMAIL ?? process.env.SEED_OWNER_EMAIL ?? "owner@graven.dev").trim();
const password = process.env.SHOWCASE_PASSWORD ?? process.env.SEED_OWNER_PASSWORD ?? "password123";
const projectName = process.env.SHOWCASE_PROJECT ?? "Website Refresh";
const allowManagedServer = process.env.DEMO_NO_SERVER !== "1";

// A fake cursor is drawn over the page so the recorded walkthrough shows where
// clicks and drags happen (headless Playwright videos do not render the pointer).
const CURSOR_SCRIPT = `(() => {
  const install = () => {
    if (!document.documentElement || document.getElementById("__demo-cursor")) return;
    const cursor = document.createElement("div");
    cursor.id = "__demo-cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.innerHTML =
      '<svg width="22" height="30" viewBox="0 0 16 22" style="display:block;transform-origin:2px 1px;transition:transform 70ms ease">' +
      '<path d="M0.7 1 L0.7 17.8 L4.9 13.7 L8.1 20.6 L10.9 19.3 L7.7 12.5 L13.9 12.5 Z" ' +
      'fill="#ffffff" stroke="#111827" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    Object.assign(cursor.style, {
      position: "fixed",
      left: "0",
      top: "0",
      zIndex: "2147483647",
      pointerEvents: "none",
      filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.4))",
      transform: "translate(-100px, -100px)",
    });
    document.documentElement.appendChild(cursor);
    const icon = cursor.firstElementChild;
    window.addEventListener("mousemove", (event) => {
      cursor.style.transform = "translate(" + event.clientX + "px, " + event.clientY + "px)";
    }, true);
    window.addEventListener("mousedown", () => { icon.style.transform = "scale(0.82)"; }, true);
    window.addEventListener("mouseup", () => { icon.style.transform = "scale(1)"; }, true);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", install);
  } else {
    install();
  }
})();`;

function log(message) {
  console.log(`[demo] ${message}`);
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function isHealthy(url) {
  try {
    const response = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(2000) });
    if (!response.ok) return false;
    const body = await response.json();
    return body?.status === "ok";
  } catch {
    return false;
  }
}

function runNodeScript(script, env) {
  const result = spawnSync(process.execPath, [path.join(projectRoot, script)], {
    cwd: projectRoot,
    env,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`${script} failed:\n${result.stdout ?? ""}${result.stderr ?? ""}`);
  }
}

async function startManagedServer() {
  const nextBin = path.join(projectRoot, "node_modules", "next", "dist", "bin", "next");
  if (!fs.existsSync(nextBin)) {
    throw new Error("Next.js is not installed. Run `npm install` first.");
  }
  if (!fs.existsSync(path.join(projectRoot, ".next", "BUILD_ID"))) {
    throw new Error(
      `No production build found at .next and no server is running at ${baseUrl}.\n` +
        "Run `npm run build` first, or start a server and set BASE_URL.",
    );
  }

  let parsed;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new Error(`BASE_URL is not a valid URL: ${baseUrl}`);
  }
  if (!["127.0.0.1", "localhost", "::1"].includes(parsed.hostname)) {
    throw new Error(`Auto-start only supports local BASE_URL hosts, got ${parsed.hostname}.`);
  }
  const port = parsed.port || (parsed.protocol === "https:" ? "443" : "80");

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "teamwork-demo-db-"));
  const databaseUrl = `file:${path.join(tempDir, "app.db")}`;
  const env = {
    ...process.env,
    DATABASE_URL: databaseUrl,
    AUTH_SECRET: "demo-capture-secret-at-least-32-characters-long",
    AUTH_TRUST_HOST: "true",
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_ENV: "production",
    PORT: port,
  };

  log(`Provisioning temporary database ${databaseUrl}`);
  runNodeScript("scripts/migrate.mjs", env);
  runNodeScript("scripts/seed.mjs", env);

  log(`Starting production server on ${baseUrl}`);
  const child = spawn(process.execPath, [nextBin, "start", "-p", port], {
    cwd: projectRoot,
    env,
    stdio: ["ignore", "pipe", "pipe"],
    detached: process.platform !== "win32",
  });

  let serverOutput = "";
  child.stdout.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });
  child.stderr.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });

  const stop = async () => {
    if (child.exitCode === null && child.signalCode === null) {
      try {
        if (process.platform !== "win32" && child.pid) process.kill(-child.pid, "SIGTERM");
        else child.kill("SIGTERM");
      } catch {
        // Process already exited.
      }
      const exited = await Promise.race([
        once(child, "exit").then(() => true),
        delay(4000).then(() => false),
      ]);
      if (!exited) {
        try {
          if (process.platform !== "win32" && child.pid) process.kill(-child.pid, "SIGKILL");
          else child.kill("SIGKILL");
        } catch {
          // Process already exited.
        }
      }
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  };

  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      await stop();
      throw new Error(`Server exited before becoming healthy.\n${serverOutput.slice(-3000)}`);
    }
    if (await isHealthy(baseUrl)) return { stop };
    await delay(400);
  }

  await stop();
  throw new Error(`Server did not become healthy at ${baseUrl} within 60s.\n${serverOutput.slice(-3000)}`);
}

function createCursor() {
  return { x: CAPTURE_WIDTH - 30, y: CAPTURE_HEIGHT - 30 };
}

async function glide(page, cursor, targetX, targetY, durationMs = 420) {
  const steps = Math.max(1, Math.round(durationMs / 22));
  const start = { x: cursor.x, y: cursor.y };
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    await page.mouse.move(start.x + (targetX - start.x) * eased, start.y + (targetY - start.y) * eased);
    await page.waitForTimeout(14);
  }
  cursor.x = targetX;
  cursor.y = targetY;
}

async function centerOf(locator, offsetX = 0.5, offsetY = 0.5) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Could not resolve element bounds.");
  return { x: box.x + box.width * offsetX, y: box.y + box.height * offsetY, box };
}

async function clickLocator(page, cursor, locator, { duration = 420, pause = 90 } = {}) {
  const { x, y } = await centerOf(locator);
  await glide(page, cursor, x, y, duration);
  await page.waitForTimeout(pause);
  await page.mouse.down();
  await page.waitForTimeout(65);
  await page.mouse.up();
}

async function record() {
  const videoDir = fs.mkdtempSync(path.join(os.tmpdir(), "teamwork-demo-video-"));
  const browser = await chromium.launch({ headless: true });
  let webmPath = "";
  try {
    // Sign in once without recording so the walkthrough starts on the app itself.
    const authContext = await browser.newContext({
      viewport: { width: CAPTURE_WIDTH, height: CAPTURE_HEIGHT },
      colorScheme: "light",
      locale: "en-US",
      timezoneId: "UTC",
    });
    const authPage = await authContext.newPage();
    log(`Signing in as ${email}`);
    await authPage.goto(`${baseUrl}/sign-in`, { waitUntil: "networkidle" });
    await authPage.getByLabel("Email", { exact: true }).fill(email);
    await authPage.getByLabel("Password", { exact: true }).fill(password);
    await authPage.getByRole("button", { name: "Sign in", exact: true }).click();
    try {
      await authPage.waitForURL(/\/projects(?:\?.*)?$/, { timeout: 20_000 });
    } catch {
      const alertText = await authPage
        .locator('[role="alert"]')
        .allTextContents()
        .catch(() => []);
      throw new Error(
        `Sign-in did not reach /projects. Check credentials.${alertText.length ? ` Alert: ${alertText.join(" ")}` : ""}`,
      );
    }
    const storageState = await authContext.storageState();
    await authContext.close();

    const context = await browser.newContext({
      viewport: { width: CAPTURE_WIDTH, height: CAPTURE_HEIGHT },
      deviceScaleFactor: 1,
      colorScheme: "light",
      locale: "en-US",
      timezoneId: "UTC",
      reducedMotion: "no-preference",
      storageState,
      recordVideo: { dir: videoDir, size: { width: CAPTURE_WIDTH, height: CAPTURE_HEIGHT } },
    });
    const page = await context.newPage();
    const video = page.video();
    const cursor = createCursor();

    await page.addInitScript({ content: CURSOR_SCRIPT });
    await page.mouse.move(cursor.x, cursor.y);

    log("Opening the projects page");
    await page.goto(`${baseUrl}/projects`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const projectLink = page
      .locator('section[aria-label="Projects list"]')
      .getByRole("heading", { name: projectName, exact: true })
      .getByRole("link");
    if ((await projectLink.count()) === 0) {
      throw new Error(
        `Project "${projectName}" was not found. Seed demo data first: npm run db:migrate && npm run db:seed`,
      );
    }
    await page.waitForTimeout(700);

    // Projects page → demo project board.
    await clickLocator(page, cursor, projectLink.first(), { duration: 500 });
    await page.waitForURL(/\/projects\/[^/]+$/, { timeout: 20_000 });
    await page.waitForLoadState("networkidle");
    await page.getByRole("heading", { name: projectName, exact: true }).waitFor({ timeout: 15_000 });
    for (const label of ["Backlog", "To Do", "In progress", "In review", "Done"]) {
      await page.getByRole("region", { name: `${label} column` }).waitFor();
    }
    await page.waitForTimeout(800);

    // Drag a Backlog task into To Do.
    log("Dragging a task from Backlog to To Do");
    const dragHandle = page.getByRole("button", { name: "Move task Collect brand references" });
    const targetColumn = page.getByRole("region", { name: "To Do column" });
    const handleCenter = await centerOf(dragHandle);
    const target = await centerOf(targetColumn, 0.5, 0.72);
    await glide(page, cursor, handleCenter.x, handleCenter.y, 520);
    await page.waitForTimeout(140);
    await page.mouse.down();
    await page.waitForTimeout(140);
    // Cross the 6px activation threshold, then carry the card to the target column.
    await glide(page, cursor, handleCenter.x + 12, handleCenter.y + 10, 120);
    await glide(page, cursor, target.x, target.y, 950);
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(800);

    // Open a task detail modal and let it breathe.
    log("Opening the task detail modal");
    const openTask = page.getByRole("button", { name: "Open task Redesign pricing page" });
    await clickLocator(page, cursor, openTask, { duration: 480 });
    const dialog = page.getByRole("dialog");
    await dialog.waitFor({ timeout: 10_000 });
    await page.waitForTimeout(1_100);
    await clickLocator(page, cursor, dialog.getByRole("button", { name: "Cancel" }), {
      duration: 420,
    });
    await dialog.waitFor({ state: "hidden", timeout: 10_000 });
    await page.waitForTimeout(300);

    // Toggle dark mode and hold on the board.
    log("Toggling dark mode");
    const themeToggle = page.locator("aside").getByRole("button", {
      name: "Toggle light and dark mode",
    });
    await clickLocator(page, cursor, themeToggle, { duration: 500 });
    await page.waitForFunction(() => document.documentElement.classList.contains("dark"), null, {
      timeout: 5_000,
    });
    await glide(page, cursor, CAPTURE_WIDTH - 90, CAPTURE_HEIGHT - 80, 450);
    await page.waitForTimeout(1_150);
    log("Capture complete");

    await context.close();
    webmPath = await video.path();
  } finally {
    await browser.close();
  }
  return { webmPath, videoDir };
}

function detectContentStart(webmPath) {
  // Playwright's recording opens on a white about:blank page and then the route
  // loading skeleton before the projects content paints. Find the first frame
  // with the loaded header (dark text / primary button) in the content area.
  const sampleFps = 25;
  const sampleWidth = 64;
  const sampleHeight = 40;
  const result = spawnSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      webmPath,
      "-t",
      "3",
      "-vf",
      `fps=${sampleFps},scale=${sampleWidth}:${sampleHeight},format=gray`,
      "-f",
      "rawvideo",
      "-pix_fmt",
      "gray",
      "pipe:1",
    ],
    { maxBuffer: sampleWidth * sampleHeight * sampleFps * 4 * 2 },
  );
  if (result.status !== 0 || !result.stdout?.length) return 0;
  const frameSize = sampleWidth * sampleHeight;
  const data = result.stdout;
  const frameCount = Math.floor(data.length / frameSize);
  const xStart = Math.floor(sampleWidth * 0.25);
  const yEnd = Math.floor(sampleHeight * 0.25);
  let firstPaint = -1;
  for (let frame = 0; frame < frameCount; frame++) {
    const offset = frame * frameSize;
    let nonWhite = 0;
    let headerDark = 0;
    for (let y = 0; y < sampleHeight; y++) {
      for (let x = 0; x < sampleWidth; x++) {
        const value = data[offset + y * sampleWidth + x];
        if (value < 240) nonWhite++;
        if (x >= xStart && y < yEnd && value < 170) headerDark++;
      }
    }
    if (firstPaint < 0 && nonWhite > 16) firstPaint = frame;
    if (headerDark >= 4) return Math.max(0, frame / sampleFps - 0.01);
  }
  return firstPaint >= 0 ? Math.max(0, firstPaint / sampleFps - 0.01) : 0;
}

function encodeGif(webmPath) {
  const outputDir = path.dirname(outputPath);
  fs.mkdirSync(outputDir, { recursive: true });
  const trimStart = detectContentStart(webmPath);
  const filter =
    `[0:v]trim=start=${trimStart.toFixed(3)},setpts=PTS-STARTPTS,fps=${GIF_FPS},` +
    `scale=${GIF_WIDTH}:-1:flags=lanczos,split[frames][palette];` +
    `[palette]palettegen=max_colors=${GIF_MAX_COLORS}:stats_mode=diff:reserve_transparent=0[paletteout];` +
    `[frames][paletteout]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`;

  try {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-loglevel",
        "error",
        "-i",
        webmPath,
        "-filter_complex",
        filter,
        "-loop",
        "0",
        outputPath,
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
  } catch (error) {
    throw new Error(
      `ffmpeg is required to encode the demo GIF and failed: ${error.stderr?.toString?.() || error.message}`,
    );
  }

  const bytes = fs.statSync(outputPath).size;
  const info = execFileSync("magick", ["identify", "-format", "%m %w %h", `${outputPath}[0]`], {
    encoding: "utf8",
  }).trim();
  const [format, width, height] = info.split(/\s+/);
  if (format !== "GIF") throw new Error(`Expected GIF output, got ${info}.`);
  if (bytes > MAX_BYTES) {
    throw new Error(`Demo GIF is ${bytes} bytes, above the ${MAX_BYTES} byte limit.`);
  }
  log(
    `Wrote ${path.relative(projectRoot, outputPath)} (${width}x${height}, ${bytes} bytes, trimmed ${trimStart.toFixed(2)}s of blank lead-in)`,
  );
}

async function main() {
  let managedServer = null;
  let videoDir = "";
  try {
    if (await isHealthy(baseUrl)) {
      log(`Using server already running at ${baseUrl}`);
    } else if (allowManagedServer) {
      managedServer = await startManagedServer();
    } else {
      throw new Error(`No healthy server at ${baseUrl} and DEMO_NO_SERVER=1.`);
    }

    const recorded = await record();
    videoDir = recorded.videoDir;
    encodeGif(recorded.webmPath);
  } finally {
    if (videoDir) fs.rmSync(videoDir, { recursive: true, force: true });
    if (managedServer) await managedServer.stop();
  }
}

main().catch((error) => {
  console.error(`[demo] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
