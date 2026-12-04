export interface ImageQualityAssessment {
  brightnessMean: number;
  sharpnessVariance: number;
  warnings: string[];
}

/**
 * Analyze a small, downsampled RGBA buffer. This deliberately uses simple,
 * advisory heuristics only; it does not detect faces, identity, pose, or acceptance.
 */
export function analyzeImagePixels(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): ImageQualityAssessment {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 3 || height < 3) {
    throw new Error("Image sample must be at least 3 × 3 pixels.");
  }
  if (pixels.length !== width * height * 4) {
    throw new Error("Image sample has an unexpected pixel buffer length.");
  }

  const grayscale = new Float32Array(width * height);
  let brightnessTotal = 0;
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    const gray = 0.2126 * pixels[offset]! + 0.7152 * pixels[offset + 1]! + 0.0722 * pixels[offset + 2]!;
    grayscale[index] = gray;
    brightnessTotal += gray;
  }

  const brightnessMean = brightnessTotal / (width * height);
  const laplacianValues: number[] = [];
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      laplacianValues.push(
        4 * grayscale[index]! -
        grayscale[index - width]! -
        grayscale[index + width]! -
        grayscale[index - 1]! -
        grayscale[index + 1]!,
      );
    }
  }

  const laplacianMean = laplacianValues.reduce((sum, value) => sum + value, 0) / laplacianValues.length;
  const sharpnessVariance = laplacianValues.reduce((sum, value) => sum + (value - laplacianMean) ** 2, 0) / laplacianValues.length;
  const warnings: string[] = [];

  if (brightnessMean < 45) warnings.push("May be too dark; check that the subject is clearly visible.");
  if (brightnessMean > 210) warnings.push("May be overexposed; check for lost image detail.");
  if (sharpnessVariance < 35) warnings.push("May be soft or blurry; inspect the image at full size.");

  return {
    brightnessMean: Math.round(brightnessMean * 10) / 10,
    sharpnessVariance: Math.round(sharpnessVariance * 10) / 10,
    warnings,
  };
}
