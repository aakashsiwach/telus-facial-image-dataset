"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { liveQuery } from "dexie";
import Image from "next/image";
import {
  Archive, Camera, Check, CheckCircle2, CircleHelp, FileImage, FolderOpen, AlertTriangle,
  Images, LockKeyhole, Plus, ShieldCheck, Trash2, UploadCloud, Users, X,
} from "lucide-react";
import { db, deleteParticipantData, ensureDefaultParticipant } from "@/lib/db";
import { processImage } from "@/lib/image-processing";
import { exportParticipantArchive } from "@/lib/export";
import { expectedTaskDurationMinutes, maximumImages, minimumRequired, paymentCapAcceptedImages, participantNameSchema, projectRewardUsd, recommendedTotal } from "@/lib/validation";
import type { ImageCategory, Participant, PhotoRecord, PoseDirection } from "@/types";

const categoryMeta: Record<ImageCategory, { label: string; short: string; hint: string }> = {
  neutral: { label: "Neutral selfies", short: "Neutral", hint: "Recent, clear, front-facing photographs with a natural neutral expression." },
  pose: { label: "Head-pose photos", short: "Head pose", hint: "Photographs captured in the directions specified by the official task instructions." },
  historical: { label: "Historical photos", short: "Historical", hint: "Older photographs from your own gallery that represent earlier appearance over time." },
};
const ACTIVE_PARTICIPANT_STORAGE_KEY = "faceset-active-participant";

const poseOptions: { value: PoseDirection; label: string }[] = [
  { value: "front", label: "Front" }, { value: "left", label: "Turn left" }, { value: "right", label: "Turn right" },
  { value: "up", label: "Look up" }, { value: "down", label: "Look down" }, { value: "other", label: "Other / assigned" },
];

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function Workspace() {
  const [activeId, setActiveId] = useState<string>("");
  const [category, setCategory] = useState<ImageCategory>("neutral");
  const [pose, setPose] = useState<PoseDirection>("front");
  const [replacePhotoId, setReplacePhotoId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [newName, setNewName] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [storageUsage, setStorageUsage] = useState<{ usage?: number; quota?: number; persisted?: boolean } | null>(null);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [historicalSort, setHistoricalSort] = useState<"year-newest" | "year-oldest" | "added-newest">("year-newest");
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [consentLoadedFor, setConsentLoadedFor] = useState("");
  const [finalQcConfirmed, setFinalQcConfirmed] = useState(false);
  const [qcLoadedFor, setQcLoadedFor] = useState("");
  const [qcSaving, setQcSaving] = useState(false);
  const [filter, setFilter] = useState<"all" | ImageCategory>("all");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [photos, setPhotos] = useState<PhotoRecord[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const privacyDialogRef = useRef<HTMLDivElement>(null);
  const deleteDialogRef = useRef<HTMLDivElement>(null);
  const uploadLockRef = useRef(false);

  useEffect(() => {
    const dialog = showPrivacy ? privacyDialogRef.current : showDeleteAll ? deleteDialogRef.current : null;
    if (!dialog) return;
    const activeDialog: HTMLDivElement = dialog;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const getFocusable = () => Array.from(activeDialog.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ));
    const focusable = getFocusable();
    (focusable[0] ?? activeDialog).focus();
    function handleDialogKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (showPrivacy) setShowPrivacy(false);
        else setShowDeleteAll(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = getFocusable();
      if (!items.length) {
        event.preventDefault();
        activeDialog.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && (document.activeElement === first || !activeDialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !activeDialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleDialogKeyDown);
    return () => {
      document.removeEventListener("keydown", handleDialogKeyDown);
      previousFocus?.focus();
    };
  }, [showPrivacy, showDeleteAll]);

  useEffect(() => {
    const subscription = liveQuery(() => db.participants.orderBy("createdAt").toArray()).subscribe({
      next: setParticipants,
      error: () => setNotice("Could not read participant records from local storage."),
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setPhotos([]);
    if (!activeId) return;
    const subscription = liveQuery(() => db.photos.where("participantId").equals(activeId).reverse().sortBy("createdAt")).subscribe({
      next: setPhotos,
      error: () => setNotice("Could not read photographs from local storage."),
    });
    return () => subscription.unsubscribe();
  }, [activeId]);

  useEffect(() => {
    let alive = true;
    async function restoreWorkspace() {
      try {
        const savedId = window.localStorage.getItem(ACTIVE_PARTICIPANT_STORAGE_KEY);
        const savedParticipant = savedId ? await db.participants.get(savedId) : undefined;
        const participant = savedParticipant ?? await ensureDefaultParticipant();
        if (alive) setActiveId(participant.id);
      } catch {
        try {
          const participant = await ensureDefaultParticipant();
          if (alive) setActiveId(participant.id);
        } catch {
          if (alive) setNotice("Could not open local storage. Check browser storage permissions.");
        }
      }
    }
    void restoreWorkspace();
    if (typeof navigator !== "undefined" && navigator.storage?.persist) navigator.storage.persist().catch(() => false);
    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      navigator.storage.estimate().then(async (estimate) => {
        const persisted = navigator.storage?.persisted ? await navigator.storage.persisted().catch(() => false) : undefined;
        if (alive) setStorageUsage({ usage: estimate.usage, quota: estimate.quota, persisted });
      }).catch(() => { if (alive) setStorageUsage(null); });
    }
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!activeId) return;
    try {
      window.localStorage.setItem(ACTIVE_PARTICIPANT_STORAGE_KEY, activeId);
    } catch {
      setNotice("The active workspace could not be remembered by this browser.");
    }
  }, [activeId]);

  const counts = useMemo(() => ({
    all: photos.length,
    reviewed: photos.filter((photo) => photo.reviewed).length,
    qualityWarnings: photos.filter((photo) => (photo.qualityWarnings?.length ?? 0) > 0).length,
    neutral: photos.filter((photo) => photo.category === "neutral").length,
    pose: photos.filter((photo) => photo.category === "pose").length,
    historical: photos.filter((photo) => photo.category === "historical").length,
  }), [photos]);
  const visiblePhotos = useMemo(() => {
    const selected = filter === "all" ? photos : photos.filter((photo) => photo.category === filter);
    if (filter !== "historical") return selected;
    return [...selected].sort((a, b) => {
      if (historicalSort === "added-newest") return b.createdAt - a.createdAt;
      const ay = a.capturedYear ?? (historicalSort === "year-newest" ? -1 : Number.MAX_SAFE_INTEGER);
      const by = b.capturedYear ?? (historicalSort === "year-newest" ? -1 : Number.MAX_SAFE_INTEGER);
      return historicalSort === "year-newest" ? by - ay : ay - by;
    });
  }, [photos, filter, historicalSort]);
  const readiness = counts.reviewed >= minimumRequired && counts.reviewed === counts.all && finalQcConfirmed;
  const categoryGuidance: Record<ImageCategory, string[]> = {
    neutral: ["Face the camera directly at eye level.", "Use a relaxed, natural expression and keep your full face visible.", "Choose even light; avoid strong backlighting, filters and heavy shadows."],
    pose: ["Follow the exact directions shown in your official task.", "Move your head (not only your eyes) gently in the requested direction.", "Keep the face visible and the camera steady; label each image with its assigned direction."],
    historical: ["Choose genuine older photos from your own collection.", "Add the approximate capture year to help organize appearance over time.", "Keep original files unchanged unless the official instructions explicitly allow edits."],
  };

  useEffect(() => {
    if (!activeId) { setConsentConfirmed(false); setConsentLoadedFor(""); setFinalQcConfirmed(false); setQcLoadedFor(""); return; }
    setConsentLoadedFor("");
    setQcLoadedFor("");
    db.participants.get(activeId).then((person) => {
      setConsentConfirmed(Boolean(person?.consentConfirmedAt));
      setConsentLoadedFor(activeId);
      setFinalQcConfirmed(Boolean(person?.finalQcConfirmedAt));
      setQcLoadedFor(activeId);
    }).catch(() => setNotice("Could not read participant checklist state from local storage."));
  }, [activeId]);

  async function updateConsent(checked: boolean) {
    if (!activeId || consentLoadedFor !== activeId) return;
    const previousValue = consentConfirmed;
    // Update the controlled checkbox immediately; persist the change asynchronously.
    setConsentConfirmed(checked);
    try {
      const participant = await db.participants.get(activeId);
      if (!participant) throw new Error("Participant workspace not found.");
      if (checked) participant.consentConfirmedAt = Date.now();
      else delete participant.consentConfirmedAt;
      await db.participants.put(participant);
      if (!checked) {
        try {
          await clearFinalQcConfirmation(activeId);
        } catch {
          setNotice("Consent was updated, but the final QC confirmation could not be cleared.");
        }
      }
    } catch {
      setConsentConfirmed(previousValue);
      setNotice("Could not save the consent confirmation. Please try again.");
    }
  }

  async function updateFinalQcConfirmation(checked: boolean) {
    if (!activeId || qcLoadedFor !== activeId) return;
    const previousValue = finalQcConfirmed;
    setFinalQcConfirmed(checked);
    setQcSaving(true);
    try {
      const participant = await db.participants.get(activeId);
      if (!participant) throw new Error("Participant workspace not found.");
      if (checked) participant.finalQcConfirmedAt = Date.now();
      else delete participant.finalQcConfirmedAt;
      await db.participants.put(participant);
    } catch {
      setFinalQcConfirmed(previousValue);
      setNotice("Could not save the final QC confirmation. Please try again.");
    } finally {
      setQcSaving(false);
    }
  }

  async function clearFinalQcConfirmation(participantId: string = activeId) {
    if (!participantId) return;
    const participant = await db.participants.get(participantId);
    if (!participant?.finalQcConfirmedAt) return;
    delete participant.finalQcConfirmedAt;
    await db.participants.put(participant);
    if (participantId === activeId) setFinalQcConfirmed(false);
  }

  async function createParticipant() {
    const parsed = participantNameSchema.safeParse(newName);
    if (!parsed.success) { setNotice(parsed.error.issues[0]?.message ?? "Enter a valid name."); return; }
    const participant: Participant = { id: crypto.randomUUID(), name: parsed.data, createdAt: Date.now() };
    await db.participants.add(participant);
    setActiveId(participant.id);
    setNewName("");
    setShowNew(false);
    setNotice("Local participant workspace created.");
  }

  async function removeParticipant() {
    if (!activeId || participants.length <= 1) return;
    const current = participants.find((person) => person.id === activeId);
    if (!window.confirm(`Delete ${current?.name ?? "this participant"} and all their locally stored images? This cannot be undone.`)) return;
    await deleteParticipantData(activeId);
    const next = participants.find((person) => person.id !== activeId);
    setActiveId(next?.id ?? "");
    setNotice("Participant and associated local images deleted.");
  }

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || !activeId) return;
    if (uploadLockRef.current) {
      setNotice("An upload is already being processed. Wait for it to finish before selecting more images.");
      return;
    }
    if (!consentConfirmed) {
      setNotice("Confirm that you have permission to use these photographs and have reviewed the applicable consent terms first.");
      return;
    }
    const targetPhotoId = replacePhotoId;
    const participantId = activeId;
    const files = Array.from(fileList);
    uploadLockRef.current = true;
    setBusy(true);
    setNotice("");
    let added = 0;
    let replaced = false;
    const errors: string[] = [];

    try {
      const currentParticipant = await db.participants.get(participantId);
      if (!currentParticipant) throw new Error("Participant workspace no longer exists. Reload the page and try again.");
      const existingCount = await db.photos.where("participantId").equals(participantId).count();
      for (const file of files) {
        if (!targetPhotoId && existingCount + added >= maximumImages) {
          errors.push(`The collection limit is ${maximumImages} images per participant.`);
          break;
        }
        try {
          const processed = await processImage(file);
          const duplicate = await db.photos.where("sha256").equals(processed.sha256)
            .filter((photo) => photo.participantId === participantId && photo.id !== targetPhotoId).first();
          if (duplicate) {
            errors.push(`${file.name}: duplicate image already exists.`);
            continue;
          }
          const record: PhotoRecord = {
            id: targetPhotoId ?? crypto.randomUUID(),
            participantId,
            category,
            ...(category === "pose" ? { pose } : {}),
            originalName: file.name,
            mimeType: processed.mimeType,
            size: processed.size,
            width: processed.width,
            height: processed.height,
            sha256: processed.sha256,
            imageData: await processed.blob.arrayBuffer(),
            reviewed: false,
            createdAt: Date.now(),
            brightnessMean: processed.brightnessMean,
            sharpnessVariance: processed.sharpnessVariance,
            qualityWarnings: processed.qualityWarnings,
          };
          if (targetPhotoId) {
            await db.photos.put(record);
            replaced = true;
            break;
          }
          await db.photos.add(record);
          added += 1;
        } catch (error) {
          const errorName = error instanceof Error ? error.name : "";
          const errorMessage = error instanceof Error ? error.message : String(error);
          if (/quota/i.test(`${errorName} ${errorMessage}`)) throw error;
          errors.push(`${file.name}: ${errorMessage || "Could not process file"}`);
        }
      }

      if (added > 0 || replaced) await clearFinalQcConfirmation(participantId);
      if (replaced) setNotice(["Photograph replaced locally; review the new image again.", ...errors.slice(0, 3)].join(" "));
      else if (targetPhotoId) setNotice(["No replacement was made. The original photograph was kept.", ...errors.slice(0, 3)].join(" "));
      else setNotice([added ? `${added} image${added === 1 ? "" : "s"} added locally.` : "No images were added.", ...errors.slice(0, 3)].join(" "));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown storage error";
      setNotice(/quota|space|storage/i.test(message)
        ? "Browser storage is full or unavailable. Remove unused local photographs or export a backup, then try again."
        : `Could not save photographs locally: ${message}`);
    } finally {
      setBusy(false);
      uploadLockRef.current = false;
      setReplacePhotoId(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function toggleReviewed(photo: PhotoRecord) {
    await db.photos.update(photo.id, { reviewed: !photo.reviewed });
    await clearFinalQcConfirmation(photo.participantId);
  }
  async function updatePhotoMetadata(photo: PhotoRecord, changes: Partial<Pick<PhotoRecord, "capturedYear" | "notes">>): Promise<boolean> {
    if (changes.capturedYear !== undefined && changes.capturedYear !== null) {
      const currentYear = new Date().getFullYear();
      if (!Number.isInteger(changes.capturedYear) || changes.capturedYear < 1900 || changes.capturedYear > currentYear) {
        setNotice(`Enter a year between 1900 and ${currentYear}.`);
        return false;
      }
    }
    if (changes.notes !== undefined && changes.notes.length > 500) {
      setNotice("Notes must be 500 characters or fewer.");
      return false;
    }
    try {
      await db.photos.update(photo.id, changes);
      await clearFinalQcConfirmation(photo.participantId);
      return true;
    } catch {
      setNotice("Could not save photo details. Please try again.");
      return false;
    }
  }
  async function removePhoto(photo: PhotoRecord) {
    if (!window.confirm(`Remove ${photo.originalName} from this local workspace?`)) return;
    await db.photos.delete(photo.id);
    await clearFinalQcConfirmation(photo.participantId);
  }
  async function deleteAllLocalData() {
    if (!window.confirm("Permanently delete every participant and photograph stored by FaceSet in this browser? Export a backup first if needed. This cannot be undone.")) return;
    setBusy(true);
    try {
      await db.transaction("rw", db.participants, db.photos, async () => {
        await db.photos.clear();
        await db.participants.clear();
      });
      try { window.localStorage.removeItem(ACTIVE_PARTICIPANT_STORAGE_KEY); } catch { /* best-effort cleanup */ }
      setPhotos([]);
      setConsentConfirmed(false);
      setFinalQcConfirmed(false);
      setShowDeleteAll(false);
      const fresh = await ensureDefaultParticipant();
      setActiveId(fresh.id);
      setNotice("All previous participant and photo records were deleted from this app's local database.");
    } catch {
      setNotice("Could not delete all local records. Check browser storage permissions and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function exportArchive() {
    if (!activeParticipant) return;
    setBusy(true);
    try {
      const latestParticipant = await db.participants.get(activeId);
      if (!latestParticipant) throw new Error("Participant workspace not found.");
      const latestPhotos = await db.photos.where("participantId").equals(activeId).reverse().sortBy("createdAt");
      const blob = await exportParticipantArchive(latestParticipant, latestPhotos);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `faceset-${activeParticipant.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.zip`;
      anchor.click();
      URL.revokeObjectURL(url);
      setNotice("Archive prepared on this device. No images were uploaded.");
    } catch {
      setNotice("Could not prepare the archive. Please try again.");
    } finally { setBusy(false); }
  }

  const activeParticipant = participants.find((person) => person.id === activeId);
  return (
    <main className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white"><Images size={20}/></div>
            <div><div className="text-[15px] font-bold tracking-tight">FaceSet</div><div className="text-[10px] font-semibold uppercase tracking-[.15em] text-muted">Private image workspace</div></div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-brand/15 bg-brand/5 px-3 py-2 text-[11px] font-semibold text-brand"><LockKeyhole size={13}/> Stored on this device</div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-7 lg:grid-cols-[230px_minmax(0,1fr)] lg:px-8">
        <aside className="space-y-4">
          <section className="panel p-4">
            <div className="mb-3 flex items-center justify-between"><div className="eyebrow">Local participants</div><Users size={15} className="text-muted"/></div>
            <select aria-label="Select participant" className="field" disabled={busy || qcSaving} value={activeId} onChange={(event) => setActiveId(event.target.value)}>
              {participants.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
            <button className="btn btn-secondary mt-3 w-full" disabled={busy || qcSaving} onClick={() => setShowNew(!showNew)}><Plus size={14}/> Add participant</button>
            {showNew && <div className="mt-3 space-y-2"><input className="field" aria-label="Participant name" placeholder="Participant name" value={newName} onChange={(event) => setNewName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && createParticipant()}/><div className="flex gap-2"><button className="btn btn-primary flex-1" onClick={createParticipant}>Create</button><button className="btn btn-secondary" onClick={() => setShowNew(false)}>Cancel</button></div></div>}
            {participants.length > 1 && <button className="mt-3 flex items-center gap-2 text-xs text-red-700" disabled={busy || qcSaving} onClick={removeParticipant}><Trash2 size={13}/> Delete selected participant</button>}
          </section>

          <section className="panel p-4">
            <div className="eyebrow mb-3">Collection progress</div>
            <div className="mb-2 flex items-end justify-between"><span className="text-3xl font-bold tracking-tight">{counts.reviewed}<span className="text-base font-medium text-muted"> / {minimumRequired}</span></span><span className="text-[10px] font-semibold text-muted">SELF-REVIEWED</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-[#edf1ee]"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(100, counts.reviewed / minimumRequired * 100)}%` }}/></div>
            <p className="mt-2 text-[11px] leading-5 text-muted">The project requires {minimumRequired} valid images. This counter tracks your self-review, not provider-accepted images. Collect up to {maximumImages}; {recommendedTotal} is recommended to allow for QC rejections.</p>
            <div className="mt-4 space-y-3">
              {(["neutral", "pose", "historical"] as ImageCategory[]).map((key) => <div key={key} className="flex items-center justify-between text-xs"><span className="text-[#4d5d55]">{categoryMeta[key].label}</span><span className="font-semibold tabular-nums">{counts[key]}</span></div>)}
            </div>
          </section>

          <section className="panel p-4">
            <div className="mb-2 text-xs font-bold">Local storage diagnostics</div>
            <p className="text-[11px] leading-5 text-muted">{storageUsage?.usage !== undefined ? `Estimated site storage: ${formatBytes(storageUsage.usage)} of ${storageUsage.quota ? formatBytes(storageUsage.quota) : "unknown quota"}.` : "Browser storage estimates are unavailable."}</p>
            <p className="mt-1 text-[10px] text-muted">{storageUsage?.persisted === undefined ? "Persistence status unknown." : storageUsage.persisted ? "Browser granted persistent storage." : "Persistent storage was not granted; browser cleanup may remove local data."}</p>
            <button type="button" className="mt-3 text-xs font-semibold text-red-700 underline" onClick={() => setShowDeleteAll(true)} disabled={busy}>Delete all local FaceSet data</button>
          </section>
          <section className="rounded-2xl border border-[#dce9e1] bg-[#edf5f0] p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold text-brand"><ShieldCheck size={15}/> Privacy by design</div>
            <p className="text-[11px] leading-5 text-[#536b60]">Images stay in this browser&apos;s local database. This app has no image upload server or participant cloud sync.</p>
            <button className="mt-3 text-[11px] font-bold text-brand underline underline-offset-2" onClick={() => setShowPrivacy(true)}>Read privacy notes</button>
          </section>
        </aside>

        <section className="min-w-0 space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div><div className="eyebrow mb-2">Participant workspace</div><h1 className="text-2xl font-bold tracking-tight sm:text-[30px]">{activeParticipant?.name ?? "Loading workspace"}</h1><p className="mt-1 text-sm text-muted">Organize your images before using the official project submission process.</p></div>
            <button className="btn btn-secondary self-start sm:self-auto" onClick={exportArchive} disabled={!photos.length || busy || qcSaving}><Archive size={15}/> Export ZIP</button>
          </div>

          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="text-sm font-bold">Project reward information</div>
            <p className="mt-1 text-xs leading-5 text-muted">{`The project description states a total reward of ${projectRewardUsd} USD for successful completion. Payment calculation is capped at ${paymentCapAcceptedImages} accepted images. This local organizer cannot determine provider QC acceptance or issue payment.`}</p>
            <p className="mt-1 text-[11px] text-muted">{`Expected task duration: up to ${expectedTaskDurationMinutes} minutes · one-time submission.`}</p>
          </div>

          <div className={`rounded-2xl border p-4 ${readiness ? "border-[#c8e3d3] bg-[#eff8f2]" : "border-[#eadfca] bg-[#fffaf0]"}`}>
            <div className="flex items-start gap-3">
              {readiness ? <CheckCircle2 className="mt-0.5 text-brand" size={19}/> : <CircleHelp className="mt-0.5 text-[#9b7533]" size={19}/>}
              <div className="flex-1"><div className="text-sm font-bold">{readiness ? "Preparation checklist complete" : "Collection in progress"}</div><p className="mt-1 text-xs leading-5 text-muted">{readiness ? "You have self-reviewed all selected images and confirmed the final preparation checklist. This is not a guarantee of provider acceptance." : counts.reviewed < minimumRequired ? `Review ${minimumRequired - counts.reviewed} more image${minimumRequired - counts.reviewed === 1 ? "" : "s"} to reach the minimum self-review target.` : counts.reviewed !== counts.all ? "Mark every selected image as personally reviewed before confirming the final checklist." : "Confirm the final QC checklist to complete local preparation. Only the project provider can determine final acceptance."}</p></div>
              <span className="whitespace-nowrap text-xs font-bold tabular-nums">{counts.all} / {maximumImages}</span>
            </div>
          </div>

          <section className="panel p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3"><div><div className="eyebrow mb-1">01 / Add photographs</div><h2 className="text-lg font-bold">Choose image category</h2></div><Camera size={19} className="text-brand"/></div>
            <div className="grid gap-3 md:grid-cols-3">
              {(["neutral", "pose", "historical"] as ImageCategory[]).map((key) => <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)} className={`rounded-xl border p-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${category === key ? "border-brand bg-brand/5 ring-2 ring-brand/10" : "border-line bg-white hover:border-[#b9cec1]"}`}><div className="mb-2 flex items-center justify-between"><span className="text-xs font-bold">{categoryMeta[key].label}</span>{category === key && <Check size={14} className="text-brand"/>}</div><p className="min-h-[48px] text-[11px] leading-5 text-muted">{categoryMeta[key].hint}</p><div className="mt-2 text-[11px] font-bold text-brand">{counts[key]} added</div></button>)}
            </div>
            <div className="mt-4 rounded-xl border border-line bg-[#f8faf8] p-3"><div className="text-xs font-bold">Capture guidance</div><ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-5 text-muted">{categoryGuidance[category].map((item) => <li key={item}>{item}</li>)}</ul></div>
            {category === "pose" && <div className="mt-4 max-w-xs"><label className="mb-1.5 block text-xs font-semibold">Pose direction</label><select className="field" value={pose} onChange={(event) => setPose(event.target.value as PoseDirection)}>{poseOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><p className="mt-1 text-[10px] text-muted">Use the pose directions actually assigned in your official task.</p></div>}
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[#e4eae6] bg-[#f8faf8] p-3">
              <input aria-label="Permission and consent confirmation" type="checkbox" className="mt-1 accent-[#236b56]" checked={consentConfirmed} disabled={!activeId || consentLoadedFor !== activeId || busy} onChange={(event) => updateConsent(event.target.checked)} />
              <span className="text-xs leading-5 text-[#526159]"><strong className="text-ink">Permission and consent confirmation.</strong> I confirm I have the right and permission to use these photographs, and I have reviewed the official project consent and privacy terms, including permitted use, retention, sharing and deletion.</span>
            </label>
            <div className="mt-4">
              <button className="dropzone flex w-full flex-col items-center px-4 py-8 text-center" onClick={() => inputRef.current?.click()} disabled={busy || !consentConfirmed || consentLoadedFor !== activeId}>
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand"><UploadCloud size={21}/></div>
                <span className="text-sm font-bold">{busy ? "Processing images…" : replacePhotoId ? "Choose a replacement photograph" : "Select photographs from this device"}</span>
                <span className="mt-1 text-xs text-muted">JPG, PNG or WebP · up to 15 MB each · minimum 320 × 320 px · up to {maximumImages} images</span>
                <span className="mt-3 btn btn-primary">{busy ? "Please wait" : replacePhotoId ? "Choose replacement" : consentConfirmed ? "Browse images" : "Confirm permission to continue"}</span>
              </button>
              <input ref={inputRef} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" multiple={!replacePhotoId} disabled={!consentConfirmed || consentLoadedFor !== activeId || busy} onChange={(event) => handleFiles(event.target.files)} aria-label="Choose photographs"/>
            </div>
            {notice && <div role="status" className="mt-3 flex items-start justify-between gap-3 rounded-lg bg-[#f2f5f2] px-3 py-2 text-xs leading-5 text-[#45574d]"><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice("")}><X size={14}/></button></div>}
          </section>

          <section className="panel p-5 sm:p-6">
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><div className="eyebrow mb-1">02 / Review collection</div><h2 className="text-lg font-bold">Your photographs <span className="text-sm font-medium text-muted">({counts.all})</span></h2></div><div className="flex flex-wrap gap-1.5">{(["all", "neutral", "pose", "historical"] as const).map((key) => <button type="button" aria-pressed={filter === key} key={key} className={`rounded-lg px-3 py-2 text-[11px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${filter === key ? "bg-brand text-white" : "bg-[#f1f4f1] text-[#58675f]"}`} onClick={() => setFilter(key)}>{key === "all" ? "All" : categoryMeta[key].short}</button>)}</div></div>
            {filter === "historical" && <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f7f9f7] p-3"><div><p className="text-xs font-semibold">Historical photo timeline</p><p className="text-[10px] text-muted">Add a capture year to group older photos chronologically. Unknown years are kept visible.</p></div><label className="text-xs font-semibold">Sort by <select aria-label="Sort historical photographs" className="field mt-1 min-w-40" value={historicalSort} onChange={(event) => setHistoricalSort(event.target.value as typeof historicalSort)}><option value="year-newest">Year — newest first</option><option value="year-oldest">Year — oldest first</option><option value="added-newest">Recently added</option></select></label></div>}
            {filter === "historical" && <div className="mb-3 flex flex-wrap gap-2 text-[10px]">{Array.from(new Set(visiblePhotos.map(photo => photo.capturedYear ?? "Year unknown"))).map(year => <span key={year} className="rounded-full border border-line px-2 py-1">{year} · {visiblePhotos.filter(photo => (photo.capturedYear ?? "Year unknown") === year).length}</span>)}</div>}
            {counts.qualityWarnings > 0 && <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#eadfca] bg-[#fffaf0] p-3 text-xs leading-5 text-[#745b2c]"><AlertTriangle size={15} className="mt-0.5 shrink-0"/><span>{counts.qualityWarnings} image{counts.qualityWarnings === 1 ? " has" : "s have"} advisory quality warning{counts.qualityWarnings === 1 ? "" : "s"}. Review each warning manually; these checks do not determine face visibility or official acceptance.</span></div>}
            {!visiblePhotos.length ? <div className="rounded-xl border border-dashed border-line py-12 text-center"><FolderOpen className="mx-auto mb-3 text-[#91a198]" size={25}/><p className="text-sm font-semibold">No photographs in this view</p><p className="mt-1 text-xs text-muted">Choose a category above and add images from your device.</p></div> :
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {visiblePhotos.map((photo) => <PhotoTile key={photo.id} photo={photo} onReview={() => toggleReviewed(photo)} onRemove={() => removePhoto(photo)} onReplace={() => { setReplacePhotoId(photo.id); setCategory(photo.category); if (photo.pose) setPose(photo.pose); inputRef.current?.click(); }} onMetadataChange={(changes) => updatePhotoMetadata(photo, changes)}/>)}
              </div>}
          </section>

          <section className="panel p-4 sm:p-5">
            <div className="eyebrow mb-1">03 / Final preparation check</div>
            <h2 className="text-base font-bold">Quality-control checklist</h2>
            <p className="mt-1 text-xs leading-5 text-muted">These are preparation checks, not TELUS approval rules. The provider performs its own automated and manual QC.</p>
            <ul className="mt-3 space-y-2 text-xs text-[#526159]">
              <li className="flex items-center justify-between gap-3"><span>Personally reviewed images</span><strong>{counts.reviewed} / {minimumRequired} minimum</strong></li>
              <li className="flex items-center justify-between gap-3"><span>Images collected</span><strong>{counts.all} / {maximumImages} maximum</strong></li>
              <li className="flex items-center justify-between gap-3"><span>Requested categories represented</span><strong>{[counts.neutral, counts.pose, counts.historical].filter((count) => count > 0).length} / 3</strong></li>
              <li className="flex items-center justify-between gap-3"><span>Images with advisory warnings to inspect</span><strong>{counts.qualityWarnings}</strong></li>
            </ul>
            <label className="mt-4 flex items-start gap-2 rounded-lg bg-[#f5f7f5] p-3 text-xs leading-5 text-[#526159]">
              <input aria-label="Final image self-review confirmation" type="checkbox" className="mt-1 accent-[#236b56]" checked={finalQcConfirmed} disabled={!activeId || qcLoadedFor !== activeId || busy || qcSaving || counts.all === 0 || counts.reviewed !== counts.all} onChange={(event) => updateFinalQcConfirmation(event.target.checked)}/>
              <span>I have manually inspected my selected images, reviewed any advisory warnings, checked the assigned pose directions, and compared the collection with the official task instructions.</span>
            </label>
            <p className="mt-2 text-[10px] leading-4 text-muted">{qcSaving ? "Saving final QC confirmation…" : "This confirmation is saved locally for the selected participant. It does not mean the images have been accepted or submitted."}</p>
          </section>

          <div className="flex items-start gap-2 px-1 text-[11px] leading-5 text-muted"><FileImage size={14} className="mt-0.5 shrink-0"/> This tool organizes local files only. It does not perform facial recognition, verify identity, submit images to TELUS, or determine official QC acceptance.</div>
        </section>
      </div>

      {showDeleteAll && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10221c]/40 p-4" role="alertdialog" aria-modal="true" aria-labelledby="delete-all-title" aria-describedby="delete-all-description" ref={deleteDialogRef} tabIndex={-1}><div className="panel w-full max-w-md p-6"><h2 id="delete-all-title" className="text-lg font-bold">Delete all local data?</h2><p id="delete-all-description" className="mt-3 text-sm leading-6 text-muted">This permanently removes all participant workspaces and photographs from FaceSet in this browser profile. Export a ZIP backup first if you need to keep any images.</p><div className="mt-5 flex gap-2"><button type="button" className="btn btn-secondary flex-1" onClick={() => setShowDeleteAll(false)} disabled={busy}>Cancel</button><button type="button" className="btn flex-1 bg-red-700 text-white" onClick={deleteAllLocalData} disabled={busy}>{busy ? "Deleting…" : "Delete permanently"}</button></div></div></div>}
      {showPrivacy && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10221c]/40 p-4" role="dialog" aria-modal="true" aria-labelledby="privacy-title" ref={privacyDialogRef} tabIndex={-1}><div className="panel max-h-[85vh] w-full max-w-lg overflow-y-auto p-6"><div className="flex items-center justify-between"><h2 id="privacy-title" className="text-lg font-bold">Privacy & local storage</h2><button aria-label="Close privacy notes" onClick={() => setShowPrivacy(false)}><X size={18}/></button></div><div className="mt-4 space-y-3 text-sm leading-6 text-[#526159]"><p>Photographs and participant records are stored in IndexedDB in this browser profile on this device. The application does not send images to an application server.</p><p>Multiple participant workspaces are separate records in the same browser database. They are not separate authenticated accounts and do not sync between devices or browsers.</p><p>Browser storage can be cleared by browser settings, private browsing cleanup, or device failure. Export securely if you need a backup. Anyone with access to this browser profile may be able to access these records.</p><p>ZIP export creates a copy of the images on your device. Protect that archive as sensitive personal data.</p><p>Before collecting or sharing facial photographs, confirm consent, permitted use, retention, sharing and deletion terms in the official project documentation.</p></div><button className="btn btn-primary mt-5 w-full" onClick={() => setShowPrivacy(false)}>I understand</button></div></div>}
    </main>
  );
}

function PhotoTile({ photo, onReview, onRemove, onReplace, onMetadataChange }: { photo: PhotoRecord; onReview: () => void; onRemove: () => void; onReplace: () => void; onMetadataChange: (changes: Partial<Pick<PhotoRecord, "capturedYear" | "notes">>) => Promise<boolean> }) {
  const [src, setSrc] = useState("");
  const [capturedYear, setCapturedYear] = useState(photo.capturedYear?.toString() ?? "");
  const [notes, setNotes] = useState(photo.notes ?? "");
  const [metadataDirty, setMetadataDirty] = useState(false);
  useEffect(() => {
    setCapturedYear(photo.capturedYear?.toString() ?? "");
    setNotes(photo.notes ?? "");
    setMetadataDirty(false);
  }, [photo.capturedYear, photo.notes]);
  const [savingMetadata, setSavingMetadata] = useState(false);
  async function saveMetadata() {
    setSavingMetadata(true);
    try {
      const saved = await onMetadataChange({ capturedYear: capturedYear.trim() ? Number(capturedYear) : undefined, notes: notes.trim() || undefined });
      if (saved) setMetadataDirty(false);
    } finally {
      setSavingMetadata(false);
    }
  }
  useEffect(() => {
    const imageBlob = photo.imageData ? new Blob([photo.imageData], { type: photo.mimeType }) : photo.blob;
    if (!imageBlob) return;
    const url = URL.createObjectURL(imageBlob);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [photo.blob, photo.imageData, photo.mimeType]);
  return <article className="overflow-hidden rounded-xl border border-line bg-white">
    <div className="relative aspect-square bg-[#f0f3f0]">{src && <Image src={src} alt={`Selected ${categoryMeta[photo.category].short.toLowerCase()} photograph`} fill unoptimized sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw" className="object-cover"/>}<span className="absolute left-2 top-2 rounded-md bg-white/90 px-2 py-1 text-[9px] font-bold text-[#46564e]">{categoryMeta[photo.category].short}</span><div className="absolute right-2 top-2 flex gap-1"><button aria-label={`Replace ${photo.originalName}`} title="Replace photograph" className="rounded-md bg-white/90 p-1.5 text-brand shadow-sm" onClick={onReplace}><Camera size={13}/></button><button type="button" aria-label={`Remove ${photo.originalName}`} className="rounded-md bg-white/90 p-1.5 text-[#8b4136] shadow-sm" onClick={onRemove}><Trash2 size={13}/></button></div></div>
    <div className="p-2.5"><p className="truncate text-[11px] font-semibold" title={photo.originalName}>{photo.originalName}</p><p className="mt-1 text-[10px] text-muted">{photo.width} × {photo.height} · {formatBytes(photo.size)}</p>{(photo.qualityWarnings?.length ?? 0) > 0 && <div className="mt-2 space-y-1 rounded-lg bg-[#fff8e9] p-2 text-[10px] leading-4 text-[#745b2c]"><span className="flex items-center gap-1 font-bold"><AlertTriangle size={11}/> Check image quality</span>{photo.qualityWarnings?.map((warning) => <p key={warning}>{warning}</p>)}</div>}{photo.pose && <p className="mt-1 text-[10px] text-muted">Pose: {poseOptions.find((item) => item.value === photo.pose)?.label}</p>}
      <label className="mt-2 block text-[10px] font-semibold text-muted">Captured year (optional)
        <input aria-label={`Captured year for ${photo.originalName}`} type="number" min="1900" max={new Date().getFullYear()} value={capturedYear} onChange={(event) => { setCapturedYear(event.target.value); setMetadataDirty(true); }} className="field mt-1 py-1 text-xs"/>
      </label>
      <label className="mt-2 block text-[10px] font-semibold text-muted">Notes (optional)
        <textarea aria-label={`Notes for ${photo.originalName}`} maxLength={500} rows={2} value={notes} onChange={(event) => { setNotes(event.target.value); setMetadataDirty(true); }} className="field mt-1 py-1 text-xs"/>
      </label>
      <button type="button" disabled={!metadataDirty || savingMetadata} onClick={saveMetadata} className="mt-2 w-full rounded-lg bg-[#f1f4f1] px-2 py-1.5 text-[10px] font-bold text-[#526159] disabled:opacity-50">{savingMetadata ? "Saving details…" : metadataDirty ? "Save photo details" : "Photo details saved"}</button>
      <button className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[10px] font-bold ${photo.reviewed ? "bg-[#e9f4ed] text-brand" : "bg-[#f1f4f1] text-[#526159]"}`} onClick={onReview}>{photo.reviewed ? <CheckCircle2 size={12}/> : <Check size={12}/>} {photo.reviewed ? "Personally reviewed" : "Mark as reviewed"}</button></div>
  </article>;
}