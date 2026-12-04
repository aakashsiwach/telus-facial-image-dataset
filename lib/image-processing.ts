import { validateDimensions, validateImageFile } from "@/lib/validation";
import { analyzeImagePixels } from "@/lib/image-quality";

export interface ProcessedImage {
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  sha256: string;
  size: number;
  brightnessMean: number;
  sharpnessVariance: number;
  qualityWarnings: string[];
}

export async function processImage(file: File): Promise<ProcessedImage> {
  const fileError = validateImageFile(file);
  if (fileError) throw new Error(fileError);

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Image could not be decoded. Try another JPG, PNG or WebP file.");
  });

  try {
    const dimensionError = validateDimensions(bitmap.width, bitmap.height);
    if (dimensionError) throw new Error(dimensionError);

    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = 96;
    sampleCanvas.height = 96;
    const sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });
    let quality: { brightnessMean: number; sharpnessVariance: number; warnings: string[] };
    try {
      if (!sampleContext) throw new Error("Canvas 2D context is unavailable.");
      sampleContext.drawImage(bitmap, 0, 0, 96, 96);
      quality = analyzeImagePixels(sampleContext.getImageData(0, 0, 96, 96).data, 96, 96);
    } catch {
      // A sampling failure should not discard a decodable image. Quality analysis is advisory.
      quality = {
        brightnessMean: 0,
        sharpnessVariance: 0,
        warnings: ["Basic quality checks could not run; inspect this image manually."],
      };
    }

    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    const sha256 = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");

    return {
      blob: file.slice(0, file.size, file.type),
      mimeType: file.type,
      width: bitmap.width,
      height: bitmap.height,
      sha256,
      size: file.size,
      brightnessMean: quality.brightnessMean,
      sharpnessVariance: quality.sharpnessVariance,
      qualityWarnings: quality.warnings,
    };
  } finally {
    bitmap.close();
  }
}