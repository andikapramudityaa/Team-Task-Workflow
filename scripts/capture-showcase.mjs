#!/usr/bin/env node
/**
 * Capture the Website Refresh Kanban board in light and dark themes and combine
 * them into a single diagonal-split showcase image.
 *
 * Usage:
 *   npm run screenshots:showcase
 *
 * Environment:
 *   BASE_URL              Server to capture (default http://127.0.0.1:3400).
 *                         If nothing is listening there, the script provisions a
 *                         temporary database with migrations + demo seed and starts
 *                         `next start` on that port (requires `npm run build`).
 *   SHOWCASE_NO_SERVER=1  Never start a server; require an already-running one.
 *   SHOWCASE_EMAIL        Login email (default SEED_OWNER_EMAIL or owner@graven.dev).
 *   SHOWCASE_PASSWORD     Login password (default SEED_OWNER_PASSWORD or password123).
 *   SHOWCASE_PROJECT      Project name (default "Website Refresh").
 *   SHOWCASE_EXPECTED_TASKS  Expected task count in the header (default 12).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const screenshotsDir = path.join(projectRoot, "docs", "screenshots");
const files = {
  lightRaw: path.join(screenshotsDir, "board-light-raw.png"),
  darkRaw: path.join(screenshotsDir, "board-dark-raw.png"),
  showcase: path.join(screenshotsDir, "board-light-dark.webp"),
};

const WIDTH = 1440;
const HEIGHT = 960;
const MAX_BYTES = 250 * 1000;
const SEAM_COLOR = "#8c71ff"; // dark-theme --primary in src/app/globals.css
const SEAM_WIDTH = 2;
const DARK_POLYGON = [
  [0, 0],
  [WIDTH * 0.72, 0], // 1036.8
  [WIDTH * 0.48, HEIGHT], // 691.2
  [0, HEIGHT],
];

const baseUrl = (process.env.BASE_URL ?? "http://127.0.0.1:3400").replace(/\/+$/, "");
const email = (process.env.SHOWCASE_EMAIL ?? process.env.SEED_OWNER_EMAIL ?? "owner@graven.dev").trim();
const password = process.env.SHOWCASE_PASSWORD ?? process.env.SEED_OWNER_PASSWORD ?? "password123";
const projectName = process.env.SHOWCASE_PROJECT ?? "Website Refresh";
const expectedTasks = Number(process.env.SHOWCASE_EXPECTED_TASKS ?? 12);
const allowManagedServer = process.env.SHOWCASE_NO_SERVER !== "1";

const CAPTURE_CSS = `
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
  }
  html, body {
    overflow: hidden !important;
    scrollbar-width: none !important;
    -ms-overflow-style: none !important;
  }
  body { cursor: none !important; }
  *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
  :focus-visible { outline: none !important; }
  [data-sonner-toaster], [data-sonner-toast], [role="tooltip"] { display: none !important; }
`;

function log(message) {
  console.log(`[showcase] ${message}`);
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

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "teamwork-showcase-"));
  const databaseUrl = `file:${path.join(tempDir, "app.db")}`;
  const env = {
    ...process.env,
    DATABASE_URL: databaseUrl,
    AUTH_SECRET: "showcase-capture-secret-at-least-32-characters-long",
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

async function assertBoardState(page, theme) {
  const state = await page.evaluate(() => {
    const viewport = document.querySelector('[data-slot="horizontal-scroll-viewport"]');
    return {
      dark: document.documentElement.classList.contains("dark"),
      scrollLeft: viewport ? viewport.scrollLeft : null,
      scrollY: window.scrollY,
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: window.devicePixelRatio,
      collapsed: document
        .querySelector("aside[data-collapsed]")
        ?.getAttribute("data-collapsed"),
    };
  });
  if (state.dark !== (theme === "dark")) throw new Error(`Expected ${theme} theme, got ${JSON.stringify(state)}.`);
  if (state.scrollLeft !== 0) throw new Error(`Board horizontal scroll is ${state.scrollLeft}, expected 0.`);
  if (state.scrollY !== 0) throw new Error(`Page vertical scroll is ${state.scrollY}, expected 0.`);
  if (state.collapsed !== "false") throw new Error(`Sidebar is not expanded: ${JSON.stringify(state)}.`);
  if (state.width !== WIDTH || state.height !== HEIGHT || state.dpr !== 1) {
    throw new Error(`Unexpected viewport ${state.width}x${state.height} @${state.dpr}.`);
  }
}

async function settle(page) {
  await page.mouse.move(WIDTH - 2, 1);
  await page.evaluate(async () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))),
    );
  });
  await page.waitForTimeout(150);
}

async function setTheme(page, theme) {
  const isDark = () => page.evaluate(() => document.documentElement.classList.contains("dark"));
  if ((await isDark()) === (theme === "dark")) return;
  const toggle = page.locator("aside").getByRole("button", { name: "Toggle light and dark mode" });
  await toggle.click();
  await page.waitForFunction(
    (wantDark) => document.documentElement.classList.contains("dark") === wantDark,
    theme === "dark",
    { timeout: 5000 },
  );
}

async function capture() {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
      colorScheme: "light",
      locale: "en-US",
      timezoneId: "UTC",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();

    log(`Signing in as ${email}`);
    await page.goto(`${baseUrl}/sign-in`, { waitUntil: "networkidle" });
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    try {
      await page.waitForURL(/\/projects(?:\?.*)?$/, { timeout: 20_000 });
    } catch {
      const alertText = await page
        .locator('[role="alert"]')
        .allTextContents()
        .catch(() => []);
      throw new Error(
        `Sign-in did not reach /projects. Check credentials.${alertText.length ? ` Alert: ${alertText.join(" ")}` : ""}`,
      );
    }
    await page.waitForLoadState("networkidle");

    // Find the demo project dynamically from the projects list.
    const projectLink = page
      .locator('section[aria-label="Projects list"]')
      .getByRole("heading", { name: projectName, exact: true })
      .getByRole("link");
    if ((await projectLink.count()) === 0) {
      throw new Error(
        `Project "${projectName}" was not found. Seed demo data first: npm run db:migrate && npm run db:seed`,
      );
    }
    const projectHref = await projectLink.first().getAttribute("href");
    if (!projectHref) throw new Error(`Could not resolve board URL for "${projectName}".`);

    log(`Opening board ${projectHref}`);
    await page.goto(`${baseUrl}${projectHref}`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: projectName, exact: true }).waitFor({ timeout: 15_000 });
    for (const label of ["Backlog", "To Do", "In progress", "In review", "Done"]) {
      await page.getByRole("region", { name: `${label} column` }).waitFor();
    }

    const badgeText = (await page.getByText(/^\d+ tasks?$/).first().textContent())?.trim() ?? "";
    const taskCount = Number.parseInt(badgeText, 10);
    if (Number.isFinite(expectedTasks) && expectedTasks > 0 && taskCount !== expectedTasks) {
      throw new Error(
        `Board shows "${badgeText}" but ${expectedTasks} tasks were expected. ` +
          "Point BASE_URL at a database seeded with the demo data.",
      );
    }
    if ((await page.getByRole("button", { name: "Open task Audit current sitemap" }).count()) === 0) {
      throw new Error(
        "Demo task 'Audit current sitemap' is missing. Seed demo data with npm run db:migrate && npm run db:seed.",
      );
    }

    // Expanded desktop sidebar, board scrolled to the far left, page at the top.
    const aside = page.locator("aside[data-collapsed]");
    if ((await aside.getAttribute("data-collapsed")) !== "false") {
      await page.getByRole("button", { name: "Expand sidebar" }).click();
      await page.waitForFunction(
        () => document.querySelector("aside[data-collapsed]")?.getAttribute("data-collapsed") === "false",
        { timeout: 5000 },
      );
    }
    await page.locator('[data-slot="horizontal-scroll-viewport"]').evaluate((el) => {
      el.scrollLeft = 0;
    });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.addStyleTag({ content: CAPTURE_CSS });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(200);

    // Light capture.
    await setTheme(page, "light");
    await settle(page);
    await assertBoardState(page, "light");
    await page.screenshot({ path: files.lightRaw, type: "png", fullPage: false });
    log("Captured light board");

    // Toggle to dark on the same page state (no reload) and capture again.
    await setTheme(page, "dark");
    await settle(page);
    await assertBoardState(page, "dark");
    await page.screenshot({ path: files.darkRaw, type: "png", fullPage: false });
    log("Captured dark board");

    await context.close();
  } finally {
    await browser.close();
  }
}

function identify(file) {
  let output;
  try {
    output = execFileSync("magick", ["identify", "-format", "%m %w %h", file], {
      encoding: "utf8",
    }).trim();
  } catch (error) {
    throw new Error(
      `ImageMagick (magick) is required to composite the showcase. Details: ${error.message}`,
    );
  }
  const [format, width, height] = output.split(/\s+/);
  return { format, width: Number(width), height: Number(height) };
}

function composite() {
  for (const file of [files.lightRaw, files.darkRaw]) {
    const info = identify(file);
    if (info.format !== "PNG" || info.width !== WIDTH || info.height !== HEIGHT) {
      throw new Error(`Expected ${path.basename(file)} to be PNG ${WIDTH}x${HEIGHT}, got ${JSON.stringify(info)}.`);
    }
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "teamwork-showcase-work-"));
  try {
    const maskPath = path.join(workDir, "mask.png");
    const darkClippedPath = path.join(workDir, "dark-clipped.png");
    const combinedPath = path.join(workDir, "combined.png");
    const polygon = DARK_POLYGON.map(([x, y]) => `${x},${y}`).join(" ");
    const seamStart = DARK_POLYGON[1].join(",");
    const seamEnd = DARK_POLYGON[2].join(",");

    // White polygon = area taken from the dark capture.
    execFileSync("magick", [
      "-size",
      `${WIDTH}x${HEIGHT}`,
      "xc:black",
      "-fill",
      "white",
      "-stroke",
      "none",
      "-draw",
      `polygon ${polygon}`,
      maskPath,
    ]);
    execFileSync("magick", [
      files.darkRaw,
      maskPath,
      "-alpha",
      "off",
      "-compose",
      "CopyOpacity",
      "-composite",
      darkClippedPath,
    ]);
    execFileSync("magick", [
      files.lightRaw,
      darkClippedPath,
      "-compose",
      "over",
      "-composite",
      "-stroke",
      SEAM_COLOR,
      "-strokewidth",
      String(SEAM_WIDTH),
      "-fill",
      "none",
      "-draw",
      `line ${seamStart} ${seamEnd}`,
      combinedPath,
    ]);

    let quality = 92;
    let bytes = Number.POSITIVE_INFINITY;
    while (quality >= 60) {
      execFileSync("magick", [
        combinedPath,
        "-quality",
        String(quality),
        "-define",
        "webp:method=6",
        files.showcase,
      ]);
      bytes = fs.statSync(files.showcase).size;
      if (bytes <= MAX_BYTES) break;
      quality -= 4;
    }

    const info = identify(files.showcase);
    if (info.format !== "WEBP" || info.width !== WIDTH || info.height !== HEIGHT) {
      throw new Error(`Showcase image has wrong format/size: ${JSON.stringify(info)}.`);
    }
    if (bytes > MAX_BYTES) {
      throw new Error(`Showcase image is ${bytes} bytes, above the ${MAX_BYTES} byte limit.`);
    }
    log(`Wrote ${path.relative(projectRoot, files.showcase)} (${info.width}x${info.height}, ${bytes} bytes, quality ${quality})`);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

async function main() {
  fs.mkdirSync(screenshotsDir, { recursive: true });
  let managedServer = null;
  try {
    if (await isHealthy(baseUrl)) {
      log(`Using server already running at ${baseUrl}`);
    } else if (allowManagedServer) {
      managedServer = await startManagedServer();
    } else {
      throw new Error(`No healthy server at ${baseUrl} and SHOWCASE_NO_SERVER=1.`);
    }

    await capture();
    composite();
  } finally {
    if (managedServer) await managedServer.stop();
  }
}

main().catch((error) => {
  console.error(`[showcase] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
