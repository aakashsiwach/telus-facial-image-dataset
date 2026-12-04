import { describe, expect, it } from "vitest";
import { validateDimensions, validateImageFile, participantNameSchema, MAX_FILE_BYTES, minimumRequired, maximumImages, recommendedTotal, paymentCapAcceptedImages, projectRewardUsd, expectedTaskDurationMinutes } from "./validation";

describe("image validation", () => {
  it("accepts supported image formats within the size limit", () => {
    const file = new File(["image"], "portrait.jpg", { type: "image/jpeg" });
    expect(validateImageFile(file)).toBeNull();
  });
  it("rejects unsupported formats", () => {
    const file = new File(["data"], "portrait.gif", { type: "image/gif" });
    expect(validateImageFile(file)).toContain("JPG, PNG or WebP");
  });
  it("rejects files above 15 MB", () => {
    const file = new File([new Uint8Array(MAX_FILE_BYTES + 1)], "large.png", { type: "image/png" });
    expect(validateImageFile(file)).toContain("15 MB");
  });
  it("requires minimum image dimensions", () => {
    expect(validateDimensions(200, 500)).toContain("320 pixels");
    expect(validateDimensions(640, 480)).toBeNull();
  });
});
describe("participant names", () => {
  it("trims valid names and rejects empty names", () => {
    expect(participantNameSchema.parse("  Participant A  ")).toBe("Participant A");
    expect(participantNameSchema.safeParse("  ").success).toBe(false);
  });
});

describe("official project collection targets", () => {
  it("keeps the 24-image payment cap separate from the 30-image collection limit", () => {
    expect(minimumRequired).toBe(20);
    expect(maximumImages).toBe(30);
    expect(recommendedTotal).toBe(30);
    expect(paymentCapAcceptedImages).toBe(24);
    expect(paymentCapAcceptedImages).toBeLessThan(maximumImages);
  });

  it("documents the stated reward and expected task duration", () => {
    expect(projectRewardUsd).toBe(14);
    expect(expectedTaskDurationMinutes).toBe(30);
  });
});
