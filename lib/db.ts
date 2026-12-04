import Dexie, { type Table } from "dexie";
import type { Participant, PhotoRecord } from "@/types";

class FaceSetDatabase extends Dexie {
  participants!: Table<Participant, string>;
  photos!: Table<PhotoRecord, string>;

  constructor() {
    super("faceset-local-workspace");
    this.version(1).stores({
      participants: "id, name, createdAt",
      photos: "id, participantId, category, sha256, createdAt, [participantId+category]",
    });
  }
}

export const db = new FaceSetDatabase();

export async function ensureDefaultParticipant(): Promise<Participant> {
  const existing = await db.participants.orderBy("createdAt").first();
  if (existing) return existing;
  const participant: Participant = {
    id: crypto.randomUUID(),
    name: "Participant 1",
    createdAt: Date.now(),
  };
  await db.participants.add(participant);
  return participant;
}

export async function deleteParticipantData(participantId: string): Promise<void> {
  await db.transaction("rw", db.participants, db.photos, async () => {
    await db.photos.where("participantId").equals(participantId).delete();
    await db.participants.delete(participantId);
  });
}