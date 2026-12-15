import { getAdminFirestore } from "@/lib/firebase/admin";
import {
  firebaseToTripAvailability,
  tripAvailabilityToFirebase,
} from "@/lib/firebase/schema/trip-availability";
import { getTripMemberRole } from "@/services/trips";
import { NotTripMemberError } from "./errors";
import type { TripAvailability } from "@/lib/types/trip-availability";

export async function getTripAvailability(
  tripId: string,
): Promise<TripAvailability[]> {
  const db = getAdminFirestore();
  const snapshot = await db
    .collection("trips")
    .doc(tripId)
    .collection("availability")
    .get();
  return snapshot.docs.map((doc) =>
    firebaseToTripAvailability(doc.id, tripId, doc.data()),
  );
}

/**
 * Replaces the caller's own available dates for a trip. Any trip member
 * (Planner or Guest) may set their own availability.
 */
export async function setMyTripAvailability(
  uid: string,
  tripId: string,
  availableDates: string[],
): Promise<void> {
  const role = await getTripMemberRole(tripId, uid);
  if (role === undefined) {
    throw new NotTripMemberError(
      "Only trip members can set availability for a trip",
    );
  }

  const db = getAdminFirestore();
  await db
    .collection("trips")
    .doc(tripId)
    .collection("availability")
    .doc(uid)
    .set(
      tripAvailabilityToFirebase(Array.from(new Set(availableDates)).sort()),
    );
}
