export type ImageCategory = "neutral" | "pose" | "historical";
export type PoseDirection = "front" | "left" | "right" | "up" | "down" | "other";

export interface Participant {
  id: string;
  name: string;
  createdAt: number;
  consentConfirmedAt?: number;
  finalQcConfirmedAt?: number;
}

export interface PhotoRecord {
  id: string;
  participantId: string;
  category: ImageCategory;
  pose?: PoseDirection;
  originalName: string;
  mimeType: string;
  size: number;
  width: number;
  height: number;
  sha256: string;
  /** Binary payload stored as ArrayBuffer for Safari/WebKit IndexedDB compatibility. */
  imageData?: ArrayBuffer;
  /** Legacy Blob field retained for records created by earlier app versions. */
  blob?: Blob;
  reviewed: boolean;
  createdAt: number;
  capturedYear?: number;
  notes?: string;
  /** Advisory client-side heuristics; absent on images saved by older app versions. */
  brightnessMean?: number;
  sharpnessVariance?: number;
  qualityWarnings?: string[];
}

export interface FileCheck {
  ok: boolean;
  message?: string;
}