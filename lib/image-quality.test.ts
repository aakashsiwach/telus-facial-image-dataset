import { describe, expect, it } from "vitest";
import { analyzeImagePixels } from "./image-quality";

function pixels(width: number, height: number, colorAt: (x: number, y: number) => number) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      const value = colorAt(x, y);
      data[offset] = value;
      data[offset + 1] = value;
      data[offset + 2] = value;
      data[offset + 3] = 255;
    }
  }
  return data;
}

describe("advisory image quality checks", () => {
  it("flags dark images and low-detail samples", () => {
    const result = analyzeImagePixels(pixels(16, 16, () => 10), 16, 16);
    expect(result.brightnessMean).toBe(10);
    expect(result.warnings).toEqual(expect.arrayContaining([
      expect.stringContaining("too dark"),
      expect.stringContaining("blurry"),
    ]));
  });

  it("flags uniformly bright images as potentially overexposed", () => {
    const result = analyzeImagePixels(pixels(16, 16, () => 250), 16, 16);
    expect(result.warnings).toContain("May be overexposed; check for lost image detail.");
  });

  it("does not flag a high-contrast sample as blurry", () => {
    const result = analyzeImagePixels(pixels(16, 16, (x, y) => (x + y) % 2 ? 0 : 255), 16, 16);
    expect(result.sharpnessVariance).toBeGreaterThan(35);
    expect(result.warnings).toEqual([]);
  });

  it("rejects invalid pixel buffers", () => {
    expect(() => analyzeImagePixels(new Uint8ClampedArray(4), 3, 3)).toThrow("unexpected pixel buffer length");
  });
  it("rejects samples smaller than the supported minimum", () => {
    expect(() => analyzeImagePixels(new Uint8ClampedArray(2 * 2 * 4), 2, 2)).toThrow("at least 3");
  });

});
