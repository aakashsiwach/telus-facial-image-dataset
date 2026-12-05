import { test, expect } from "@playwright/test";

test("rejects overlapping upload events while an image is being processed", async ({ page }) => {
  // Slow only the decode operation so the second event deterministically overlaps the first.
  await page.addInitScript(`const original = window.createImageBitmap.bind(window);
    window.createImageBitmap = (...args) => new Promise((resolve, reject) => {
      window.setTimeout(() => original(...args).then(resolve, reject), 700);
    });`);
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await page.getByLabel(/Permission and consent confirmation/).check();
  const input = page.locator('input[type="file"]');
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 400;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#777";
    context.fillRect(0, 0, 400, 400);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await input.setInputFiles({ name: "single-upload.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") });
  // Dispatch another change while the first async handler still owns the upload lock.
  await input.dispatchEvent("change");
  await expect(page.getByRole("status")).toContainText("An upload is already being processed");
  await expect(page.getByText("single-upload.png")).toBeVisible();
  await expect(page.getByText("Your photographs (1)")).toBeVisible();
});

test("reports quota exhaustion and allows retry after storage is available", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await page.getByLabel(/Permission and consent confirmation/).check();
  const input = page.locator('input[type="file"]');
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 400;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#888";
    context.fillRect(0, 0, 400, 400);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  const image = { name: "quota-retry.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
  await page.evaluate(() => {
    const prototype = IDBObjectStore.prototype;
    const original = prototype.add;
    (window as typeof window & { __facesetOriginalAdd?: typeof IDBObjectStore.prototype.add }).__facesetOriginalAdd = original;
    prototype.add = function (...args: Parameters<typeof original>) {
      if (this.name === "photos") throw new DOMException("Quota exceeded", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  await input.setInputFiles(image);
  await expect(page.getByRole("status")).toContainText("Browser storage is full or unavailable");
  await page.evaluate(() => {
    const original = (window as typeof window & { __facesetOriginalAdd?: typeof IDBObjectStore.prototype.add }).__facesetOriginalAdd;
    if (original) IDBObjectStore.prototype.add = original;
  });
  await input.setInputFiles(image);
  await expect(page.getByText("quota-retry.png")).toBeVisible();
  await expect(page.getByText("Your photographs (1)")).toBeVisible();
});

test("privacy dialog and primary controls are keyboard operable", async ({ page }) => {
  await page.goto("/");
  const privacyButton = page.getByRole("button", { name: "Read privacy notes" });
  await privacyButton.focus();
  await expect(privacyButton).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Privacy & local storage" })).toBeVisible();
  const closeButton = page.getByRole("button", { name: "Close privacy notes" });
  await expect(closeButton).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(privacyButton).toBeFocused();
});
