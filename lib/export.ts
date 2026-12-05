import JSZip from "jszip";
import type { Participant, PhotoRecord } from "@/types";

export async function exportParticipantArchive(participant: Participant, photos: PhotoRecord[]): Promise<Blob> {
  const zip = new JSZip();
  const folder = zip.folder("images");
  const manifest = {
    application: "FaceSet",
    exportedAt: new Date().toISOString(),
    participant: { id: participant.id, name: participant.name, finalQcConfirmedAt: participant.finalQcConfirmedAt },
    note: "Local organizer export. Review official project instructions before external submission. 'reviewed' means participant self-check, not external approval.",
    images: photos.map((photo) => ({
      id: photo.id,
      participantId: photo.participantId,
      category: photo.category,
      pose: photo.pose,
      originalName: photo.originalName,
      mimeType: photo.mimeType,
      size: photo.size,
      width: photo.width,
      height: photo.height,
      sha256: photo.sha256,
      brightnessMean: photo.brightnessMean,
      sharpnessVariance: photo.sharpnessVariance,
      qualityWarnings: photo.qualityWarnings ?? [],
      reviewed: photo.reviewed,
      createdAt: photo.createdAt,
      capturedYear: photo.capturedYear,
      notes: photo.notes,
      file: `images/${photo.id}-${safeName(photo.originalName)}`,
    })),
  };

  for (const photo of photos) {
    const imageData = photo.imageData ?? photo.blob;
    if (imageData) folder?.file(`${photo.id}-${safeName(photo.originalName)}`, imageData);
  }
  zip.file("manifest.json", JSON.stringify(manifest, null, 2));
  zip.file("README.txt", "This archive was created locally by FaceSet. It contains personal facial photographs. Store and transfer it securely. It is not submitted to TELUS automatically.");
  return zip.generateAsync({ type: "blob" });
}

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "image";
}