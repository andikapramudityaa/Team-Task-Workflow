import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });

async function expectNoSeriousA11yViolations(page: Page, label: string) {
  // Let enter/exit animations finish so contrast checks measure settled colors.
  await page.waitForTimeout(350);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const serious = results.violations
    .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.slice(0, 3).map((node) => ({
        target: node.target.join(" "),
        html: node.html,
        summary: node.failureSummary,
      })),
    }));
  expect(serious, `${label} serious accessibility violations`).toEqual([]);
}

async function chooseOption(
  page: Page,
  dialog: Locator,
  label: string,
  option: string,
) {
  await dialog.getByLabel(label, { exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

async function chooseDate(page: Page, dialog: Locator, isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const display = `${month}/${day}/${year}`;
  await dialog.getByLabel(/^Due date:/).click();
  await page.locator(`[data-day="${display}"]`).click();
}

const owner = {
  name: "Andika Pramuditya",
  email: "owner@graven.dev",
  password: "password123",
  workspace: "Graven",
};

let inviteUrl = "";

test("first-run setup, collapsible sidebar, theme toggle, and project CRUD", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/setup$/);
  await expect(page.getByRole("heading", { name: "Set up your workspace" })).toBeVisible();
  await expectNoSeriousA11yViolations(page, "setup page");

  await page.getByLabel("Your name").fill(owner.name);
  await page.getByLabel("Email").fill(owner.email);
  await page.getByLabel("Password").fill(owner.password);
  await page.getByLabel("Workspace name").fill(owner.workspace);
  await page.getByRole("button", { name: "Create workspace" }).click();

  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
  await expect(page.getByText("No projects yet")).toBeVisible();
  await expectNoSeriousA11yViolations(page, "empty projects page");

  // Sidebar can collapse and expand, and the preference survives a reload.
  const aside = page.locator("aside[data-collapsed]");
  await expect(aside).toHaveAttribute("data-collapsed", "false");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(aside).toHaveAttribute("data-collapsed", "true");
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await page.reload();
  await expect(page.locator("aside[data-collapsed]")).toHaveAttribute("data-collapsed", "true");
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(page.locator("aside[data-collapsed]")).toHaveAttribute("data-collapsed", "false");

  // Theme toggle switches the root theme class.
  const themeToggle = page.locator("aside").getByRole("button", { name: "Toggle light and dark mode" });
  const beforeClass = await page.locator("html").getAttribute("class");
  await themeToggle.click();
  await expect
    .poll(async () => page.locator("html").getAttribute("class"))
    .not.toBe(beforeClass);
  await expectNoSeriousA11yViolations(page, "projects page in dark mode");

  // Create a project.
  await page.getByRole("button", { name: "New project" }).click();
  const createDialog = page.getByRole("dialog");
  await expect(createDialog.getByRole("heading", { name: "New project" })).toBeVisible();
  await createDialog.getByLabel("Project name").fill("Website Refresh");
  await createDialog.getByLabel(/Description/).fill("Rebuild the marketing site.");
  await createDialog.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("heading", { name: "Website Refresh" })).toBeVisible();

  // Edit the project from its actions menu.
  await page.getByRole("button", { name: "Actions for Website Refresh" }).click();
  const projectMenu = page.getByRole("menu");
  await expect(projectMenu).toBeVisible();
  const menuBox = await projectMenu.boundingBox();
  expect(menuBox?.width ?? 0).toBeGreaterThanOrEqual(176);
  const deleteMenuItem = page.getByRole("menuitem", { name: "Delete project" });
  const deleteItemBox = await deleteMenuItem.boundingBox();
  expect(deleteItemBox?.height ?? 0).toBeLessThan(44);
  const deleteItemColor = await deleteMenuItem.evaluate((el) => getComputedStyle(el).color);
  expect(deleteItemColor).toBe("rgb(252, 165, 165)");
  await page.getByRole("menuitem", { name: "Edit project" }).click();
  const editDialog = page.getByRole("dialog");
  await editDialog.getByLabel("Project name").fill("Website Launch");
  await editDialog.getByLabel(/Description/).fill("Launch the refreshed marketing site.");
  await editDialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Website Launch" })).toBeVisible();

  // Delete the project with confirmation.
  await page.getByRole("button", { name: "Actions for Website Launch" }).click();
  await page.getByRole("menuitem", { name: "Delete project" }).click();
  const deleteDialog = page.getByRole("dialog");
  await expect(deleteDialog.getByRole("heading", { name: "Delete project?" })).toBeVisible();
  await deleteDialog.getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByText("No projects yet")).toBeVisible();
});

test("owner creates an invite link and a member joins", async ({ page, browser }) => {
  await page.goto("/sign-in");
  // Invalid credentials show a dismissible alert; a new submit can show it again.
  await page.getByLabel("Email").fill(owner.email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  const signInAlert = page.locator('[role="alert"]:has(button[aria-label="Dismiss alert"])');
  await expect(signInAlert).toContainText("Invalid email or password.");
  await signInAlert.getByRole("button", { name: "Dismiss alert" }).click();
  await expect(signInAlert).toHaveCount(0);

  await page.getByLabel("Password").fill(owner.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/projects$/);

  await page.goto("/team");
  await expect(page.getByRole("heading", { name: "Team", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Create invite link" }).click();
  await expectNoSeriousA11yViolations(page, "team page");
  const inviteInput = page.getByRole("textbox", { name: "Invite link" });
  await expect(inviteInput).toBeVisible();
  inviteUrl = await inviteInput.inputValue();
  expect(inviteUrl).toContain("/invite/gr_");
  await expect(page.getByText("Owner · you")).toBeVisible();

  await page.locator("aside").getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  // A new member signs up through the copy-link invite.
  const memberContext = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const memberPage = await memberContext.newPage();
  await memberPage.goto(inviteUrl);
  await expect(memberPage.getByRole("heading", { name: "Join Graven" })).toBeVisible();

  await memberPage.getByLabel("Your name").fill("Maya Chen");
  await memberPage.getByLabel("Email").fill("maya@graven.dev");
  await memberPage.getByLabel("Password").fill("password123");
  await memberPage.getByRole("button", { name: "Join workspace" }).click();

  await expect(memberPage).toHaveURL(/\/projects$/);
  await expect(memberPage.getByText("Maya Chen")).toBeVisible();

  await memberPage.goto("/team");
  await expect(memberPage.getByRole("heading", { name: "Team", exact: true })).toBeVisible();
  const memberList = memberPage.getByRole("region", { name: "Members" });
  await expect(memberList.getByText("Andika Pramuditya")).toBeVisible();
  await expect(memberList.getByText("Maya Chen")).toBeVisible();
  await expect(memberPage.getByRole("button", { name: "Create invite link" })).toHaveCount(0);
  await expect(memberPage.getByText("Only the workspace owner can create invite links.")).toBeVisible();
  await memberContext.close();
});

test("invite is single-use and the owner sees the new member", async ({ page, browser }) => {
  // Reusing the invite link is rejected.
  const reuseContext = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const reusePage = await reuseContext.newPage();
  await reusePage.goto(inviteUrl);
  await expect(reusePage.getByRole("heading", { name: "Invite unavailable" })).toBeVisible();
  await reuseContext.close();

  // Owner sees the joined member and the retired invite.
  await page.goto("/sign-in");
  await expectNoSeriousA11yViolations(page, "sign-in page");
  await page.getByLabel("Email").fill(owner.email);
  await page.getByLabel("Password").fill(owner.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/projects$/);

  await page.goto("/team");
  await expect(page.getByText("2 members")).toBeVisible();
  await expect(page.getByText("Maya Chen")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Invite link" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Create invite link" })).toBeVisible();
});

test("project board: task CRUD, status move, drag and reload persistence", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(owner.email);
  await page.getByLabel("Password").fill(owner.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/projects$/);

  // Create a project and open its board.
  await page.getByRole("button", { name: "New project" }).click();
  const projectDialog = page.getByRole("dialog");
  await projectDialog.getByLabel("Project name").fill("Launch Board");
  await projectDialog.getByLabel(/Description/).fill("Coordinate the launch work.");
  await projectDialog.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("heading", { name: "Launch Board" })).toBeVisible();
  await page.getByRole("link", { name: "Open board" }).click();
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]+$/);
  const boardUrl = page.url();
  await expect(page.getByRole("heading", { name: "Launch Board" })).toBeVisible();
  for (const label of ["Backlog", "To Do", "In progress", "In review", "Done"]) {
    await expect(page.getByRole("region", { name: `${label} column` })).toBeAttached();
  }

  // Custom horizontal scrollbar is visible and its thumb drags the stage row.
  const scrollViewport = page.locator('[data-slot="horizontal-scroll-viewport"]');
  const scrollbar = page.locator('[data-slot="horizontal-scrollbar"]');
  await expect(scrollbar).toBeVisible();
  const thumb = page.locator('[data-slot="horizontal-scrollbar-thumb"]');
  const thumbBox = await thumb.boundingBox();
  if (!thumbBox) throw new Error("Could not resolve scrollbar thumb geometry.");
  const thumbStartX = thumbBox.x + thumbBox.width / 2;
  const thumbY = thumbBox.y + thumbBox.height / 2;
  await page.mouse.move(thumbStartX, thumbY);
  await page.mouse.down();
  await page.mouse.move(thumbStartX + 160, thumbY, { steps: 10 });
  await page.mouse.up();
  await expect
    .poll(async () => scrollViewport.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(100);
  await scrollViewport.evaluate((el) => {
    el.scrollLeft = 0;
  });
  await page.waitForTimeout(100);

  // Create a rich task from the header flow.
  await page.getByRole("button", { name: "New task" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Build onboarding checklist");
  await dialog.getByLabel(/Description/).fill("Five clear steps for new teams.");
  await chooseOption(page, dialog, "Status", "To Do");
  await chooseOption(page, dialog, "Priority", "High");
  await chooseOption(page, dialog, "Assignee", "Maya Chen");
  await chooseDate(page, dialog, "2026-12-28");
  await dialog.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const todoColumn = page.getByRole("region", { name: "To Do column" });
  await expect(todoColumn.getByText("Build onboarding checklist")).toBeVisible();
  await expect(todoColumn.getByText("High")).toBeVisible();
  await expect(todoColumn.getByText("Dec 28")).toBeVisible();
  await expect(todoColumn.getByTitle("Maya Chen")).toBeVisible();

  // Add a second task directly into Backlog.
  await page.getByRole("button", { name: "Add task to Backlog" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Write launch notes");
  await dialog.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const backlogColumn = page.getByRole("region", { name: "Backlog column" });
  await expect(backlogColumn.getByText("Write launch notes")).toBeVisible();

  // Open the task modal, edit fields, and change its stage.
  await page.getByRole("button", { name: "Open task Build onboarding checklist" }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Task details" })).toBeVisible();
  await dialog.getByLabel("Title").fill("Refine onboarding checklist");
  await chooseOption(page, dialog, "Status", "In progress");
  await chooseOption(page, dialog, "Priority", "Urgent");
  await chooseDate(page, dialog, "2026-12-27");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const progressColumn = page.getByRole("region", { name: "In progress column" });
  await expect(progressColumn.getByText("Refine onboarding checklist")).toBeVisible();
  await expect(progressColumn.getByText("Urgent")).toBeVisible();
  await expect(progressColumn.getByText("Dec 27")).toBeVisible();
  await expect(todoColumn.getByText("Refine onboarding checklist")).toHaveCount(0);
  await expectNoSeriousA11yViolations(page, "board page");

  // Open the modal and scan it with the custom dropdowns and date picker.
  await page.getByRole("button", { name: "Open task Refine onboarding checklist" }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Task details" })).toBeVisible();
  await expectNoSeriousA11yViolations(page, "task modal");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Drag the Backlog task into In progress (stages scroll horizontally on desktop now).
  const handle = page.getByRole("button", { name: "Move task Write launch notes" });
  const dragTarget = page.getByRole("region", { name: "In progress column" });
  const handleBox = await handle.boundingBox();
  const targetBox = await dragTarget.boundingBox();
  if (!handleBox || !targetBox) throw new Error("Could not resolve drag geometry.");
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height * 0.65, {
    steps: 12,
  });
  await page.mouse.up();
  await expect(progressColumn.getByText("Write launch notes")).toBeVisible();

  // Changes survive a full reload.
  await page.reload();
  await expect(
    page.getByRole("region", { name: "In progress column" }).getByText("Refine onboarding checklist"),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "In progress column" }).getByText("Write launch notes"),
  ).toBeVisible();

  // Delete the task through the modal confirmation.
  await page.getByRole("button", { name: "Open task Write launch notes" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Delete task" }).click();
  await expect(dialog.getByText("This cannot be undone.")).toBeVisible();
  await dialog.getByRole("button", { name: "Delete task" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Write launch notes")).toHaveCount(0);

  // Clean up the project and its remaining task.
  await page.goto(`${boardUrl.replace(/\/projects\/.*$/, "/projects")}`);
  await page.getByRole("button", { name: "Actions for Launch Board" }).click();
  await page.getByRole("menuitem", { name: "Delete project" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByText("No projects yet")).toBeVisible();
});

test("member can manage projects and tasks", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("maya@graven.dev");
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/projects$/);

  await page.getByRole("button", { name: "New project" }).click();
  const projectDialog = page.getByRole("dialog");
  await projectDialog.getByLabel("Project name").fill("Member Board");
  await projectDialog.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("heading", { name: "Member Board" })).toBeVisible();
  await page.getByRole("link", { name: "Open board" }).click();
  await expect(page.getByRole("heading", { name: "Member Board" })).toBeVisible();

  await page.getByRole("button", { name: "New task" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Member-owned task");
  await chooseOption(page, dialog, "Priority", "Low");
  await dialog.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "To Do column" }).getByText("Member-owned task"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Open task Member-owned task" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Member-updated task");
  await chooseOption(page, dialog, "Status", "Done");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Done column" }).getByText("Member-updated task"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Open task Member-updated task" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Delete task" }).click();
  await dialog.getByRole("button", { name: "Delete task" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Member-updated task")).toHaveCount(0);

  await page.goto("/projects");
  await page.getByRole("button", { name: "Actions for Member Board" }).click();
  await page.getByRole("menuitem", { name: "Delete project" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByText("No projects yet")).toBeVisible();
});

test("mobile: board scrolls horizontally and task dialog is full-screen", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(owner.email);
  await page.getByLabel("Password").fill(owner.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/projects$/);

  await page.getByRole("button", { name: "New project" }).click();
  const projectDialog = page.getByRole("dialog");
  await projectDialog.getByLabel("Project name").fill("Mobile Board");
  await projectDialog.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("heading", { name: "Mobile Board" })).toBeVisible();
  await page.getByRole("link", { name: "Open board" }).click();
  await expect(page.getByRole("heading", { name: "Mobile Board" })).toBeVisible();

  // Page itself does not overflow; the board region scrolls horizontally.
  const pageOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(pageOverflow).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Add task to Backlog" }).click();
  const dialog = page.getByRole("dialog");
  await page.waitForTimeout(300);
  const box = await dialog.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  expect(box.width).toBeGreaterThanOrEqual(388);
  expect(box.height).toBeGreaterThanOrEqual(840);
  expect(box.x).toBeLessThanOrEqual(1);
  expect(box.y).toBeLessThanOrEqual(1);

  await dialog.getByLabel("Title").fill("Mobile task");
  await dialog.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const backlog = page.getByRole("region", { name: "Backlog column" });
  await expect(backlog.getByText("Mobile task")).toBeVisible();

  // Open it again and use the custom priority dropdown on mobile.
  await page.getByRole("button", { name: "Open task Mobile task" }).click();
  const mobileDialog = page.getByRole("dialog");
  await expect(mobileDialog.getByRole("heading", { name: "Task details" })).toBeVisible();
  await chooseOption(page, mobileDialog, "Priority", "High");
  await mobileDialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(backlog.getByText("High")).toBeVisible();

  await page.goto("/projects");
  await page.getByRole("button", { name: "Actions for Mobile Board" }).click();
  await page.getByRole("menuitem", { name: "Delete project" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByText("No projects yet")).toBeVisible();
  await context.close();
});
