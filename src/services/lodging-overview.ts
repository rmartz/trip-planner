import { getAdminFirestore } from "@/lib/firebase/admin";
import { firebaseToLodging } from "@/lib/firebase/schema/lodging";
import type { LodgingRecord } from "@/lib/types/lodging";
import { TripRole } from "@/lib/types/trip";
import { computeLodgingOverview } from "@/lib/trips/lodging";
import type { LodgingOverview } from "@/lib/trips/lodging";
import { NotFoundError, PlannerOnlyError } from "./errors";

type DocumentReference = FirebaseFirestore.DocumentReference;

export interface StopLodgingOverview extends LodgingOverview {
  records: LodgingRecord[];
}

/** The trip's ref, once `uid` is confirmed as an account member of it. */
export async function getTripRefForMember(uid: string, tripId: string) {
  const tripRef = getAdminFirestore().collection("trips").doc(tripId);
  const memberDoc = await tripRef.collection("members").doc(uid).get();
  if (!memberDoc.exists) {
    throw new NotFoundError("Trip not found");
  }
  return tripRef;
}

async function readStopLodging(
  tripRef: DocumentReference,
  stopRef: DocumentReference,
): Promise<StopLodgingOverview> {
  const [members, nonAccountMembers, lodging] = await Promise.all([
    tripRef.collection("members").get(),
    tripRef.collection("nonAccountMembers").get(),
    stopRef.collection("lodging").get(),
  ]);
  const memberIds = [...members.docs, ...nonAccountMembers.docs].map(
    (doc) => doc.id,
  );
  const records = lodging.docs.map((doc) =>
    firebaseToLodging(doc.id, stopRef.id, doc.data()),
  );
  return { ...computeLodgingOverview(memberIds, records), records };
}

/**
 * Recomputes the trip's lodging gap count from this stop. MVP trips have a
 * single stop (#678), so that stop's gap is the trip's gap. Callers run it
 * after their write has committed, so a failure here is logged rather than
 * thrown: the write succeeded and the next lodging write recomputes the count.
 */
export async function recomputeLodgingGapCount(
  tripRef: DocumentReference,
  stopRef: DocumentReference,
): Promise<void> {
  try {
    const { gapCount } = await readStopLodging(tripRef, stopRef);
    await tripRef.update({ gapCount });
  } catch (error) {
    console.error("Failed to recompute the lodging gap count", error);
  }
}

/** Every lodging record for the stop with demand and supply. Planners only. */
export async function getLodgingOverview(
  uid: string,
  tripId: string,
  stopId: string,
): Promise<StopLodgingOverview> {
  const tripRef = await getTripRefForMember(uid, tripId);
  const memberDoc = await tripRef.collection("members").doc(uid).get();
  if (memberDoc.data()?.["role"] !== TripRole.Planner) {
    throw new PlannerOnlyError();
  }

  const stopRef = tripRef.collection("stops").doc(stopId);
  const stopDoc = await stopRef.get();
  if (!stopDoc.exists) {
    throw new NotFoundError("Stop not found");
  }

  return readStopLodging(tripRef, stopRef);
}
