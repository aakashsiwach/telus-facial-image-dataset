import { describe, expect, it } from "vitest";
import { analyzeImagePixels } from "@/lib/image-quality";

describe("image quality boundary conditions", () => {
  it("rejects too-small sample dimensions", () => {
    expect(() => analyzeImagePixels(new Uint8ClampedArray(4 * 2 * 2), 2, 2))
      .toThrow("at least 3");
  });

  it("does not classify a uniform midtone as blurred by brightness alone", () => {
    const width = 8;
    const height = 8;
    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i += 1) {
      pixels[i * 4] = 120;
      pixels[i * 4 + 1] = 120;
      pixels[i * 4 + 2] = 120;
      pixels[i * 4 + 3] = 255;
    }
    const result = analyzeImagePixels(pixels, width, height);
    expect(result.brightnessMean).toBe(120);
    expect(result.warnings).toContain("May be soft or blurry; inspect the image at full size.");
  });
});
