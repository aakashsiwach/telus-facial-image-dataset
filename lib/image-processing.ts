import { validateDimensions, validateImageFile } from "@/lib/validation";

export interface ProcessedImage {
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  sha256: string;
  size: number;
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

    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    const sha256 = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");

    return {
      blob: file.slice(0, file.size, file.type),
      mimeType: file.type,
      width: bitmap.width,
      height: bitmap.height,
      sha256,
      size: file.size,
    };
  } finally {
    bitmap.close();
  }
}