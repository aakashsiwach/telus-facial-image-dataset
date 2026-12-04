import { z } from "zod";

export const MAX_FILE_BYTES = 15 * 1024 * 1024;
export const MIN_IMAGE_EDGE = 320;
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const participantNameSchema = z.string().trim().min(1, "Enter a participant name").max(60, "Name must be 60 characters or fewer");

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type as (typeof ACCEPTED_TYPES)[number])) {
    return "Use a JPG, PNG or WebP image.";
  }
  if (file.size <= 0) return "This file is empty.";
  if (file.size > MAX_FILE_BYTES) return "Image must be 15 MB or smaller.";
  return null;
}

export function validateDimensions(width: number, height: number): string | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return "The image could not be read.";
  if (Math.min(width, height) < MIN_IMAGE_EDGE) return "Image is too small. Both dimensions must be at least 320 pixels.";
  return null;
}

/** Project submission targets. The 24-image figure is a payment cap, not an upload cap. */
export const minimumRequired = 20;
export const maximumImages = 30;
export const recommendedTotal = 30;
export const paymentCapAcceptedImages = 24;
export const projectRewardUsd = 14;
export const expectedTaskDurationMinutes = 30;