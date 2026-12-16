import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { LodgingStatus } from "@/lib/types/lodging";
import { recomputeLodgingGapCount } from "./lodging-overview";

/**
 * Clears a member who left the trip out of its lodging at every stop: deletes
 * their records, sends anyone sharing with them back to needing a place, and
 * drops them from every host's invitations, then recomputes the trip's lodging
 * gap. Runs in a transaction so a guest accepting their offer at the same
 * moment can't end up staying with someone no longer on the trip.
 */
export async function removeMemberLodging(
  tripRef: FirebaseFirestore.DocumentReference,
  memberId: string,
): Promise<void> {
  const changedStops = await getAdminFirestore().runTransaction(async (tx) => {
    const stops = await tx.get(tripRef.collection("stops"));
    const lodgingByStop = await Promise.all(
      stops.docs.map(async (stop) => ({
        lodging: await tx.get(stop.ref.collection("lodging")),
        stopRef: stop.ref,
      })),
    );
    const changed: FirebaseFirestore.DocumentReference[] = [];
    for (const { lodging, stopRef } of lodgingByStop) {
      const wrote = lodging.docs.map((doc) => releaseMember(tx, doc, memberId));
      if (wrote.includes(true)) changed.push(stopRef);
    }
    return changed;
  });
  // Each recompute writes the trip's one gapCount from its stop, which holds
  // while MVP trips have a single stop (#678); revisit with multi-stop trips.
  for (const stopRef of changedStops) {
    await recomputeLodgingGapCount(tripRef, stopRef);
  }
}

/** Writes this record's part of the cleanup; returns whether it wrote. */
function releaseMember(
  tx: FirebaseFirestore.Transaction,
  doc: FirebaseFirestore.QueryDocumentSnapshot,
  memberId: string,
): boolean {
  const data = doc.data();
  const invitedUids = data["invitedUids"] as unknown;
  if (doc.id === memberId) {
    tx.delete(doc.ref);
    return true;
  }
  if (
    data["status"] === LodgingStatus.SharingWith &&
    data["sharingWithUid"] === memberId
  ) {
    tx.set(doc.ref, {
      status: LodgingStatus.NeedLodging,
      updatedAt: FieldValue.serverTimestamp(),
    });
    return true;
  }
  if (Array.isArray(invitedUids) && invitedUids.includes(memberId)) {
    tx.update(doc.ref, {
      invitedUids: FieldValue.arrayRemove(memberId),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return true;
  }
  return false;
}
