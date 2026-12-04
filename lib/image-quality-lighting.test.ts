import { describe, expect, it } from "vitest";
import { analyzeImagePixels } from "@/lib/image-quality";

function solidSample(value: number, width = 12, height = 12): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    data[offset] = value;
    data[offset + 1] = value;
    data[offset + 2] = value;
    data[offset + 3] = 255;
  }
  return data;
}

describe("lighting sample fixtures", () => {
  it("flags an intentionally dark sample for manual review", () => {
    const result = analyzeImagePixels(solidSample(20), 12, 12);
    expect(result.brightnessMean).toBe(20);
    expect(result.warnings.join(" ")).toContain("too dark");
  });

  it("flags an intentionally overexposed sample for manual review", () => {
    const result = analyzeImagePixels(solidSample(245), 12, 12);
    expect(result.brightnessMean).toBe(245);
    expect(result.warnings.join(" ")).toContain("overexposed");
  });

  it("does not report brightness warnings for a midtone sample", () => {
    const result = analyzeImagePixels(solidSample(128), 12, 12);
    expect(result.brightnessMean).toBe(128);
    expect(result.warnings.join(" ")).not.toContain("too dark");
    expect(result.warnings.join(" ")).not.toContain("overexposed");
  });

  it("rejects malformed pixel buffers", () => {
    expect(() => analyzeImagePixels(new Uint8ClampedArray(4), 12, 12)).toThrow("unexpected pixel buffer length");
  });
});
