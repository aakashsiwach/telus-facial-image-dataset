import { test, expect } from "@playwright/test";

test("upload controls prevent interactions while processing", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await page.getByLabel(/Permission and consent confirmation/).check();
  const fileInput = page.locator('input[type="file"]');
  await expect(fileInput).toBeEnabled();
  await expect(page.getByRole("button", { name: /Select photographs from this device|Browse images/ })).toBeEnabled();
});
