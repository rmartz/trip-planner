import type { Firestore } from "firebase-admin/firestore";
import type { SeedDoc } from "@/server/dev-seed";

const MAX_BATCH_WRITES = 499;

/** Writes seed documents at their full paths, replacing any that exist. */
export async function writeSeedDocs(
  db: Firestore,
  docs: readonly SeedDoc[],
): Promise<void> {
  for (let i = 0; i < docs.length; i += MAX_BATCH_WRITES) {
    const batch = db.batch();
    for (const { path, data } of docs.slice(i, i + MAX_BATCH_WRITES)) {
      batch.set(db.doc(path), data);
    }
    await batch.commit();
  }
}
