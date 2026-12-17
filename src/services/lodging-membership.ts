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
  const stopRefs = await getAdminFirestore().runTransaction(async (tx) => {
    const stops = await tx.get(tripRef.collection("stops"));
    const lodgingByStop = await Promise.all(
      stops.docs.map((stop) => tx.get(stop.ref.collection("lodging"))),
    );
    for (const doc of lodgingByStop.flatMap((lodging) => lodging.docs)) {
      const data = doc.data();
      const invitedUids = data["invitedUids"] as unknown;
      if (doc.id === memberId) {
        tx.delete(doc.ref);
      } else if (
        data["status"] === LodgingStatus.SharingWith &&
        data["sharingWithUid"] === memberId
      ) {
        tx.set(doc.ref, {
          status: LodgingStatus.NeedLodging,
          updatedAt: FieldValue.serverTimestamp(),
        });
      } else if (Array.isArray(invitedUids) && invitedUids.includes(memberId)) {
        tx.update(doc.ref, {
          invitedUids: FieldValue.arrayRemove(memberId),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    }
    return stops.docs.map((stop) => stop.ref);
  });
  // Every call recomputes, so the pass after the removal also repairs a gap
  // the first pass failed to store. Each recompute writes the trip's one
  // gapCount from its stop, which holds while MVP trips have a single stop
  // (#678); revisit with multi-stop trips.
  for (const stopRef of stopRefs) {
    await recomputeLodgingGapCount(tripRef, stopRef);
  }
}
