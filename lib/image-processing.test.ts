import { beforeEach, describe, expect, it, vi } from "vitest";
import { processImage } from "@/lib/image-processing";

function patternedImageFile() {
  const file = new File([new Uint8Array([1, 2, 3])], "fixture.png", { type: "image/png" });
  Object.defineProperty(file, "arrayBuffer", {
    configurable: true,
    value: async () => new Uint8Array([1, 2, 3]).buffer,
  });
  return file;
}

describe("processImage resilience", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps a decodable image when canvas quality sampling is unavailable", async () => {
    const bitmap = { width: 400, height: 400, close: vi.fn() };
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));
    const context = {
      drawImage: vi.fn(),
      getImageData: vi.fn(() => { throw new Error("Canvas readback disabled"); }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
    vi.spyOn(crypto.subtle, "digest").mockResolvedValue(new Uint8Array(32).buffer);

    const result = await processImage(patternedImageFile());

    expect(result.width).toBe(400);
    expect(result.qualityWarnings).toContain("Basic quality checks could not run; inspect this image manually.");
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it("rejects image files that cannot be decoded", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValue(new Error("decode error")));
    await expect(processImage(patternedImageFile())).rejects.toThrow("Image could not be decoded");
  });
});
