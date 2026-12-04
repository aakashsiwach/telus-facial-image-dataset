export type ImageCategory = "neutral" | "pose" | "historical";
export type PoseDirection = "front" | "left" | "right" | "up" | "down" | "other";

export interface Participant {
  id: string;
  name: string;
  createdAt: number;
  consentConfirmedAt?: number;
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
  blob: Blob;
  reviewed: boolean;
  createdAt: number;
  capturedYear?: number;
  notes?: string;
}

export interface FileCheck {
  ok: boolean;
  message?: string;
}