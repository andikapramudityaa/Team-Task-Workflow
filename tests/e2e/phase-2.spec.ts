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
