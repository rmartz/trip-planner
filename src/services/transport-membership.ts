import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { isTransportDirection } from "@/lib/firebase/schema/transportation";
import { TransportationStatus } from "@/lib/types/transportation";
import { recomputeTransportGapCount } from "./transportation";

/**
 * Clears a member who left the trip out of its transport: deletes their
 * entries, sends anyone riding with them back to needing a ride, and drops
 * them from every driver's seat offers, then recomputes the trip's transport
 * gap. Runs in a transaction so a rider claiming a seat in their car at the
 * same moment can't be left in a car that no longer exists.
 */
export async function removeMemberTransport(
  tripRef: FirebaseFirestore.DocumentReference,
  memberId: string,
): Promise<void> {
  const transportRef = tripRef.collection("transportation");
  await getAdminFirestore().runTransaction(async (tx) => {
    const snapshot = await tx.get(transportRef);
    for (const doc of snapshot.docs) {
      const data = doc.data();
      const offeredToUids = data["offeredToUids"] as unknown;
      if (data["uid"] === memberId) {
        tx.delete(doc.ref);
      } else if (
        data["ridingWithUid"] === memberId &&
        isTransportDirection(data["direction"])
      ) {
        tx.set(doc.ref, {
          direction: data["direction"],
          routeName: "",
          status: TransportationStatus.NeedTransportation,
          uid: data["uid"] as string,
          updatedAt: FieldValue.serverTimestamp(),
        });
      } else if (
        Array.isArray(offeredToUids) &&
        offeredToUids.includes(memberId)
      ) {
        tx.update(doc.ref, {
          offeredToUids: FieldValue.arrayRemove(memberId),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    }
  });
  await recomputeTransportGapCount(tripRef);
}
