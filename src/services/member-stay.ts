import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { firebaseToTrip } from "@/lib/firebase/schema/trip";
import { toDateKey } from "@/lib/dates";
import { validateStay } from "@/lib/trips/stay";
import type { MemberStay, StayValidationError } from "@/lib/trips/stay";
import { TripRole } from "@/lib/types/trip";
import { ForbiddenError, NotFoundError, PlannerOnlyError } from "./errors";

const STAY_ERROR_MESSAGES: Record<StayValidationError, string> = {
  departure_before_arrival: "Departure must be on or after arrival",
  invalid_date: "Dates must be YYYY-MM-DD",
  outside_trip: "Dates must fall within the trip",
};

/**
 * Sets a member's arrival and departure dates, replacing both. An absent date
 * is cleared, so the member attends from the trip's start or until its end.
 *
 * Members set their own dates. Planners also set them for non-account members,
 * who cannot sign in to do it themselves.
 */
export async function setMemberStay(
  uid: string,
  tripId: string,
  memberId: string,
  stay: MemberStay,
): Promise<void> {
  const db = getAdminFirestore();
  const tripRef = db.collection("trips").doc(tripId);

  const [requesterDoc, tripDoc] = await Promise.all([
    tripRef.collection("members").doc(uid).get(),
    tripRef.get(),
  ]);
  if (!requesterDoc.exists || !tripDoc.exists) {
    throw new NotFoundError("Trip not found");
  }

  const targetRef =
    memberId === uid
      ? requesterDoc.ref
      : await getNonAccountTargetRef(
          tripRef,
          memberId,
          requesterDoc.data()?.["role"],
        );

  const trip = firebaseToTrip(tripDoc.id, tripDoc.data() ?? {});
  const error = validateStay(stay, {
    startDate: toDateKey(trip.startDate),
    endDate: toDateKey(trip.endDate),
  });
  if (error !== undefined) {
    throw new Error(STAY_ERROR_MESSAGES[error]);
  }

  await targetRef.update({
    arrivalDate: stay.arrivalDate ?? FieldValue.delete(),
    departureDate: stay.departureDate ?? FieldValue.delete(),
  });
}

async function getNonAccountTargetRef(
  tripRef: FirebaseFirestore.DocumentReference,
  memberId: string,
  requesterRole: unknown,
): Promise<FirebaseFirestore.DocumentReference> {
  const nonAccountDoc = await tripRef
    .collection("nonAccountMembers")
    .doc(memberId)
    .get();
  if (!nonAccountDoc.exists) {
    throw new ForbiddenError("You can only change your own dates");
  }
  if (requesterRole !== TripRole.Planner) {
    throw new PlannerOnlyError(
      "Only Planners can set dates for non-account members",
    );
  }
  return nonAccountDoc.ref;
}
