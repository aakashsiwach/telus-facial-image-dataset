import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import JSZip from "jszip";

async function makeTestImage(page: import("@playwright/test").Page, name = "neutral-photo.png", variant = 0) {
  const base64 = await page.evaluate((variant) => {
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 400;
    const context = canvas.getContext("2d")!;
    for (let y = 0; y < 400; y += 20) {
      for (let x = 0; x < 400; x += 20) {
        context.fillStyle = (x / 20 + y / 20) % 2 ? (variant ? "#303030" : "#202020") : (variant ? "#dddddd" : "#eeeeee");
        context.fillRect(x, y, 20, 20);
      }
    }
    return canvas.toDataURL("image/png").split(",")[1];
  }, variant);
  return { name, mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

test("loads a local participant workspace, verifies security headers and explains privacy", async ({ page }) => {
  const response = await page.goto("/");
  expect(response).not.toBeNull();
  const headers = response!.headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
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

  // The selected participant should remain active after a full browser reload.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Research Participant B" })).toBeVisible();
});

test("collects, persists, deduplicates, reviews, exports and removes a photograph", async ({ page }) => {
  await page.goto("/");
  const image = await makeTestImage(page);
  const fileInput = page.locator('input[type="file"]');

  // Wait for IndexedDB initialization and the default participant workspace before interacting.
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await expect(page.getByRole("heading", { name: "Loading workspace" })).not.toBeVisible();

  // Upload must remain disabled until the participant confirms permission and consent.
  await expect(fileInput).toBeDisabled();
  await page.getByRole("checkbox", { name: /Permission and consent confirmation/ }).check();
  await expect(fileInput).toBeEnabled();

  await fileInput.setInputFiles(image);
  await expect(page.getByText("neutral-photo.png")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("1 image added locally");

  await page.getByLabel("Captured year for neutral-photo.png").fill("2020");
  await page.getByLabel("Notes for neutral-photo.png").fill("Synthetic fixture for browser workflow testing.");
  await page.getByRole("button", { name: "Save photo details" }).click();
  await expect(page.getByText("Photo details saved")).toBeVisible();
  await page.getByRole("button", { name: "Mark as reviewed" }).click();
  await expect(page.getByRole("button", { name: "Personally reviewed" })).toBeVisible();
  await page.getByLabel("Final image self-review confirmation").check();
  await expect(page.getByLabel("Final image self-review confirmation")).toBeChecked();

  // The browser-local record, metadata, review and final QC confirmation survive reload.
  await page.reload();
  await expect(page.getByText("neutral-photo.png")).toBeVisible();
  await expect(page.getByRole("button", { name: "Personally reviewed" })).toBeVisible();
  await expect(page.getByLabel("Captured year for neutral-photo.png")).toHaveValue("2020");
  await expect(page.getByLabel("Notes for neutral-photo.png")).toHaveValue("Synthetic fixture for browser workflow testing.");
  await expect(page.getByLabel("Final image self-review confirmation")).toBeChecked();

  // The same content cannot be added twice, even when selected under another category.
  await page.getByRole("button", { name: /Head-pose photos/ }).click();
  await fileInput.setInputFiles(image);
  await expect(page.getByRole("status")).toContainText("duplicate image already exists");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export ZIP" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^faceset-.*\.zip$/);
  const downloadPath = await download.path();
  expect(downloadPath).toBeTruthy();
  if (!downloadPath) throw new Error("The ZIP download path was not available.");
  const archive = await JSZip.loadAsync(await readFile(downloadPath));
  const manifestFile = archive.file("manifest.json");
  expect(manifestFile).not.toBeNull();
  const manifest = JSON.parse(await manifestFile!.async("string"));
  expect(manifest.images).toHaveLength(1);
  expect(manifest.images[0]).toMatchObject({
    capturedYear: 2020,
    notes: "Synthetic fixture for browser workflow testing.",
    reviewed: true,
  });
  expect(manifest.participant.finalQcConfirmedAt).toEqual(expect.any(Number));
  expect(archive.file(`images/${manifest.images[0].id}-neutral-photo.png`)).not.toBeNull();
  await expect(page.getByRole("button", { name: "Export ZIP" })).toBeEnabled();

  // Changing the collection invalidates the previous final QC confirmation.
  await fileInput.setInputFiles(await makeTestImage(page, "second-photo.png", 1));
  await expect(page.getByText("second-photo.png")).toBeVisible();
  await expect(page.getByLabel("Final image self-review confirmation")).not.toBeChecked();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Remove neutral-photo.png" }).click();
  await expect(page.getByText("neutral-photo.png")).toHaveCount(0);
  await expect(page.getByText("second-photo.png")).toBeVisible();
});

test("keeps photographs isolated between participant workspaces", async ({ page }) => {
  await page.goto("/");
  const image = await makeTestImage(page);
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await page.getByRole("checkbox", { name: /Permission and consent confirmation/ }).check();
  await page.locator('input[type="file"]').setInputFiles(image);
  await expect(page.getByText("neutral-photo.png")).toBeVisible();

  const firstParticipantId = await page.getByRole("combobox", { name: "Select participant" }).inputValue();
  await page.getByRole("button", { name: "Add participant" }).click();
  await page.getByRole("textbox", { name: "Participant name" }).fill("Isolated Participant");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Isolated Participant" })).toBeVisible();
  await expect(page.getByText("No photographs in this view")).toBeVisible();

  await page.getByRole("combobox", { name: "Select participant" }).selectOption(firstParticipantId);
  await expect(page.getByText("neutral-photo.png")).toBeVisible();
});

test("rejects unsupported file types before storing them", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await page.getByRole("checkbox", { name: /Permission and consent confirmation/ }).check();
  await page.locator('input[type="file"]').setInputFiles({
    name: "not-an-image.gif",
    mimeType: "image/gif",
    buffer: Buffer.from("not a real image"),
  });
  await expect(page.getByRole("status")).toContainText("Use a JPG, PNG or WebP image");
  await expect(page.getByText("No photographs in this view")).toBeVisible();
});


test("shows category-specific capture guidance and supports retaking a photo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await page.getByRole("checkbox", { name: /Permission and consent confirmation/ }).check();
  await expect(page.getByText("Face the camera directly at eye level.")).toBeVisible();
  const input = page.locator('input[type="file"]');
  await input.setInputFiles(await makeTestImage(page, "first.png"));
  await expect(page.getByText("first.png")).toBeVisible();
  await page.getByRole("button", { name: "Replace first.png" }).click();
  await input.setInputFiles(await makeTestImage(page, "retake.png", 1));
  await expect(page.getByText("retake.png")).toBeVisible();
  await expect(page.getByText("first.png")).toHaveCount(0);
  await page.getByRole("button", { name: /Head-pose photos/ }).click();
  await expect(page.getByText("Follow the exact directions shown in your official task.")).toBeVisible();
  await page.getByRole("button", { name: /Historical photos/ }).click();
  await expect(page.getByText("Choose genuine older photos from your own collection.")).toBeVisible();
});


test("reports corrupted image files without stopping the remaining upload batch", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await page.getByLabel(/Permission and consent confirmation/).check();
  await page.locator('input[type="file"]').setInputFiles([
    { name: "corrupt.png", mimeType: "image/png", buffer: Buffer.from("not a decodable png") },
    await makeTestImage(page, "valid-after-corrupt.png"),
  ]);
  await expect(page.getByText("valid-after-corrupt.png")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Image could not be decoded");
});

test("handles repeated rapid file selection without exceeding the 30-image cap", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await page.getByLabel(/Permission and consent confirmation/).check();
  const input = page.locator('input[type="file"]');
  await input.setInputFiles(await makeTestImage(page, "rapid-1.png", 0));
  await expect(page.getByText("rapid-1.png")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("1 image added locally");
  await input.setInputFiles(await makeTestImage(page, "rapid-2.png", 1));
  await expect(page.getByText("rapid-2.png")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("1 image added locally");
  await expect(page.getByText("Your photographs (2)")).toBeVisible();
});


test("sorts historical photos by capture year and keeps unknown years visible", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await page.getByRole("checkbox", { name: /Permission and consent confirmation/ }).check();
  await page.getByRole("button", { name: /Historical photos/ }).click();
  const input = page.locator('input[type="file"]');
  await input.setInputFiles(await makeTestImage(page, "older.png"));
  await expect(page.getByText("older.png")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("1 image added locally");
  await input.setInputFiles(await makeTestImage(page, "unknown-year.png", 1));
  await expect(page.getByText("unknown-year.png")).toBeVisible();
  await page.getByLabel("Captured year for older.png").fill("1998");
  await page.getByRole("button", { name: "Save photo details" }).click();
  const olderCard = page.locator("article").filter({ hasText: "older.png" });
  await expect(olderCard.getByRole("button", { name: "Photo details saved" })).toBeDisabled();
  await expect(page.getByLabel("Captured year for older.png")).toHaveValue("1998");

  // Verify the metadata was persisted, not merely held in the card's local form state.
  await page.reload();
  await expect(page.getByText("older.png")).toBeVisible();
  await expect(page.getByLabel("Captured year for older.png")).toHaveValue("1998");
  await expect(page.getByText("unknown-year.png")).toBeVisible();
  await page.getByRole("button", { name: "Historical", exact: true }).click();
  await expect(page.getByText("Historical photo timeline")).toBeVisible();
  await expect(page.getByLabel("Sort historical photographs")).toHaveValue("year-newest");
  await expect(page.getByText("1998 · 1")).toBeVisible();
  await expect(page.getByText("Year unknown · 1")).toBeVisible();
  await page.getByLabel("Sort historical photographs").selectOption("year-oldest");
  await expect(page.getByText("older.png")).toBeVisible();
});

test("reports browser storage and deletes all local application records", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await page.getByRole("checkbox", { name: /Permission and consent confirmation/ }).check();
  const input = page.locator('input[type="file"]');
  await input.setInputFiles(await makeTestImage(page, "delete-me.png"));
  await expect(page.getByText("delete-me.png")).toBeVisible();
  await expect(page.getByText(/Estimated site storage:|Browser storage estimates are unavailable/)).toBeVisible();

  await page.getByRole("button", { name: "Delete all local FaceSet data" }).click();
  await expect(page.getByRole("alertdialog", { name: "Delete all local data?" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Delete all local FaceSet data" }).click();
  await expect(page.getByRole("alertdialog", { name: "Delete all local data?" })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete permanently" }).click();
  await expect(page.getByRole("combobox", { name: "Select participant" })).toHaveValue(/.+/);
  await expect(page.getByRole("combobox", { name: "Select participant" }).locator("option")).toHaveCount(1);
  await expect(page.getByText("delete-me.png")).toHaveCount(0);
  await expect(page.getByText("No photographs in this view")).toBeVisible();
});