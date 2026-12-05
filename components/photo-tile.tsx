"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AlertTriangle, Camera, Check, CheckCircle2, Trash2 } from "lucide-react";
import { categoryMeta, formatBytes, poseOptions } from "@/lib/workspace-config";
import type { PhotoRecord } from "@/types";

interface PhotoTileProps {
  photo: PhotoRecord;
  onReview: () => void;
  onRemove: () => void;
  onReplace: () => void;
  onMetadataChange: (changes: Partial<Pick<PhotoRecord, "capturedYear" | "notes">>) => Promise<boolean>;
}

export default function PhotoTile({
  photo,
  onReview,
  onRemove,
  onReplace,
  onMetadataChange,
}: PhotoTileProps) {
  const [imageUrl, setImageUrl] = useState("");
  const [capturedYear, setCapturedYear] = useState(photo.capturedYear?.toString() ?? "");
  const [notes, setNotes] = useState(photo.notes ?? "");
  const [metadataDirty, setMetadataDirty] = useState(false);
  const [savingMetadata, setSavingMetadata] = useState(false);

  useEffect(() => {
    setCapturedYear(photo.capturedYear?.toString() ?? "");
    setNotes(photo.notes ?? "");
    setMetadataDirty(false);
  }, [photo.capturedYear, photo.notes]);

  useEffect(() => {
    const imageBlob = photo.imageData
      ? new Blob([photo.imageData], { type: photo.mimeType })
      : photo.blob;

    if (!imageBlob) {
      setImageUrl("");
      return;
    }

    const objectUrl = URL.createObjectURL(imageBlob);
    setImageUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [photo.blob, photo.imageData, photo.mimeType]);

  async function saveMetadata() {
    setSavingMetadata(true);

    try {
      const saved = await onMetadataChange({
        capturedYear: capturedYear.trim() ? Number(capturedYear) : undefined,
        notes: notes.trim() || undefined,
      });

      if (saved) setMetadataDirty(false);
    } finally {
      setSavingMetadata(false);
    }
  }

  return (
    <article className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="relative aspect-square bg-[#f0f3f0]">
        {imageUrl && (
          <Image
            src={imageUrl}
            alt={`Selected ${categoryMeta[photo.category].short.toLowerCase()} photograph`}
            fill
            unoptimized
            sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="object-cover"
          />
        )}
        <span className="absolute left-2 top-2 rounded-md bg-white/90 px-2 py-1 text-[9px] font-bold text-[#46564e]">
          {categoryMeta[photo.category].short}
        </span>
        <div className="absolute right-2 top-2 flex gap-1">
          <button
            type="button"
            aria-label={`Replace ${photo.originalName}`}
            title="Replace photograph"
            className="rounded-md bg-white/90 p-1.5 text-brand shadow-sm"
            onClick={onReplace}
          >
            <Camera size={13} />
          </button>
          <button
            type="button"
            aria-label={`Remove ${photo.originalName}`}
            className="rounded-md bg-white/90 p-1.5 text-[#8b4136] shadow-sm"
            onClick={onRemove}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <div className="p-2.5">
        <p className="truncate text-[11px] font-semibold" title={photo.originalName}>
          {photo.originalName}
        </p>
        <p className="mt-1 text-[10px] text-muted">
          {photo.width} × {photo.height} · {formatBytes(photo.size)}
        </p>

        {photo.qualityWarnings && photo.qualityWarnings.length > 0 && (
          <div className="mt-2 space-y-1 rounded-lg bg-[#fff8e9] p-2 text-[10px] leading-4 text-[#745b2c]">
            <span className="flex items-center gap-1 font-bold">
              <AlertTriangle size={11} />
              Check image quality
            </span>
            {photo.qualityWarnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </div>
        )}

        {photo.pose && (
          <p className="mt-1 text-[10px] text-muted">
            Pose: {poseOptions.find((option) => option.value === photo.pose)?.label}
          </p>
        )}

        <label className="mt-2 block text-[10px] font-semibold text-muted">
          Captured year (optional)
          <input
            aria-label={`Captured year for ${photo.originalName}`}
            type="number"
            min="1900"
            max={new Date().getFullYear()}
            value={capturedYear}
            onChange={(event) => {
              setCapturedYear(event.target.value);
              setMetadataDirty(true);
            }}
            className="field mt-1 py-1 text-xs"
          />
        </label>

        <label className="mt-2 block text-[10px] font-semibold text-muted">
          Notes (optional)
          <textarea
            aria-label={`Notes for ${photo.originalName}`}
            maxLength={500}
            rows={2}
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              setMetadataDirty(true);
            }}
            className="field mt-1 py-1 text-xs"
          />
        </label>

        <button
          type="button"
          disabled={!metadataDirty || savingMetadata}
          onClick={saveMetadata}
          className="mt-2 w-full rounded-lg bg-[#f1f4f1] px-2 py-1.5 text-[10px] font-bold text-[#526159] disabled:opacity-50"
        >
          {savingMetadata ? "Saving details…" : metadataDirty ? "Save photo details" : "Photo details saved"}
        </button>

        <button
          type="button"
          className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[10px] font-bold ${photo.reviewed ? "bg-[#e9f4ed] text-brand" : "bg-[#f1f4f1] text-[#526159]"}`}
          onClick={onReview}
        >
          {photo.reviewed ? <CheckCircle2 size={12} /> : <Check size={12} />}
          {photo.reviewed ? "Personally reviewed" : "Mark as reviewed"}
        </button>
      </div>
    </article>
  );
}
