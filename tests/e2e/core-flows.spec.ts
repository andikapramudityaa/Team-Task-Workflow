import { expect, test } from "@playwright/test";

test.describe.configure({ mode: "serial" });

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

  await page.getByLabel("Your name").fill(owner.name);
  await page.getByLabel("Email").fill(owner.email);
  await page.getByLabel("Password").fill(owner.password);
  await page.getByLabel("Workspace name").fill(owner.workspace);
  await page.getByRole("button", { name: "Create workspace" }).click();

  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
  await expect(page.getByText("No projects yet")).toBeVisible();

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
  await page.getByLabel("Email").fill(owner.email);
  await page.getByLabel("Password").fill(owner.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/projects$/);

  await page.goto("/team");
  await expect(page.getByRole("heading", { name: "Team", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Create invite link" }).click();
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
    await expect(page.getByRole("region", { name: `${label} column` })).toBeVisible();
  }

  // Create a rich task from the header flow.
  await page.getByRole("button", { name: "New task" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Build onboarding checklist");
  await dialog.getByLabel(/Description/).fill("Five clear steps for new teams.");
  await dialog.getByLabel("Status").selectOption("TODO");
  await dialog.getByLabel("Priority").selectOption("HIGH");
  await dialog.getByLabel("Assignee").selectOption({ label: "Maya Chen" });
  await dialog.getByLabel("Due date").fill("2026-12-28");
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
  await dialog.getByLabel("Status").selectOption("IN_PROGRESS");
  await dialog.getByLabel("Priority").selectOption("URGENT");
  await dialog.getByLabel("Due date").fill("2026-12-27");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const progressColumn = page.getByRole("region", { name: "In progress column" });
  await expect(progressColumn.getByText("Refine onboarding checklist")).toBeVisible();
  await expect(progressColumn.getByText("Urgent")).toBeVisible();
  await expect(progressColumn.getByText("Dec 27")).toBeVisible();
  await expect(todoColumn.getByText("Refine onboarding checklist")).toHaveCount(0);

  // Drag the Backlog task into Done.
  const handle = page.getByRole("button", { name: "Move task Write launch notes" });
  const doneColumn = page.getByRole("region", { name: "Done column" });
  const handleBox = await handle.boundingBox();
  const doneBox = await doneColumn.boundingBox();
  if (!handleBox || !doneBox) throw new Error("Could not resolve drag geometry.");
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(doneBox.x + doneBox.width / 2, doneBox.y + Math.min(doneBox.height / 2, 160), {
    steps: 12,
  });
  await page.mouse.up();
  await expect(doneColumn.getByText("Write launch notes")).toBeVisible();

  // Changes survive a full reload.
  await page.reload();
  await expect(
    page.getByRole("region", { name: "In progress column" }).getByText("Refine onboarding checklist"),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Done column" }).getByText("Write launch notes"),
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
  await dialog.getByLabel("Priority").selectOption("LOW");
  await dialog.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "To Do column" }).getByText("Member-owned task"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Open task Member-owned task" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Member-updated task");
  await dialog.getByLabel("Status").selectOption("DONE");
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
