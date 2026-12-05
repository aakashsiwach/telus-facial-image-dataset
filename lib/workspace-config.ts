import type { ImageCategory, PoseDirection } from "@/types";

export const ACTIVE_PARTICIPANT_STORAGE_KEY = "faceset-active-participant";

export const categoryMeta: Record<ImageCategory, { label: string; short: string; hint: string }> = {
  neutral: {
    label: "Neutral selfies",
    short: "Neutral",
    hint: "Recent, clear, front-facing photographs with a natural neutral expression.",
  },
  pose: {
    label: "Head-pose photos",
    short: "Head pose",
    hint: "Photographs captured in the directions specified by the official task instructions.",
  },
  historical: {
    label: "Historical photos",
    short: "Historical",
    hint: "Older photographs from your own gallery that represent earlier appearance over time.",
  },
};

export const poseOptions: { value: PoseDirection; label: string }[] = [
  { value: "front", label: "Front" },
  { value: "left", label: "Turn left" },
  { value: "right", label: "Turn right" },
  { value: "up", label: "Look up" },
  { value: "down", label: "Look down" },
  { value: "other", label: "Other / assigned" },
];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
