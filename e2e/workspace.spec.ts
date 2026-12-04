import { test, expect } from "@playwright/test";

test("loads a local participant workspace and explains privacy", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Private image workspace")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Choose image category" })).toBeVisible();
  await expect(page.getByText("Stored on this device")).toBeVisible();
  await page.getByRole("button", { name: "Read privacy notes" }).click();
  await expect(page.getByRole("heading", { name: "Privacy & local storage" })).toBeVisible();
  await page.getByRole("button", { name: "I understand" }).click();
});

test("supports creating and switching local participant workspaces", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add participant" }).click();
  await page.getByRole("textbox", { name: "Participant name" }).fill("Research Participant B");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Research Participant B" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
});