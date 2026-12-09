import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { transportationEntryId } from "@/lib/firebase/schema/transportation";
import {
  TransportationStatus,
  type TransportDirection,
} from "@/lib/types/transportation";
import { NotFoundError, ValidationError } from "./errors";
import { getTripRefForMember } from "./lodging-overview";
import { writeNotificationsForTransportOffer } from "./notify-offer";

type DocumentReference = FirebaseFirestore.DocumentReference;
type Transaction = FirebaseFirestore.Transaction;

const DIRECTION_LABELS: Record<TransportDirection, string> = {
  home: "Ride home",
  there: "Ride there",
};

export interface SeatOfferCandidates {
  candidateUids: string[];
  offeredToUids: string[];
}

function readStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

async function getOfferingDriver(
  tripRef: DocumentReference,
  driverUid: string,
  direction: TransportDirection,
  tx?: Transaction,
) {
  const ref = tripRef
    .collection("transportation")
    .doc(transportationEntryId(driverUid, direction));
  const doc = await (tx === undefined ? ref.get() : tx.get(ref));
  if (!doc.exists) {
    throw new NotFoundError(
      "You haven't set your transport for this direction",
    );
  }
  if (doc.data()?.["status"] !== TransportationStatus.DrivingWithSeats) {
    throw new ValidationError("Only drivers offering seats can offer them");
  }
  return { data: doc.data() ?? {}, ref };
}

/** Account members (Planners included) who need a ride in this direction. */
async function getEligibleRiderUids(
  tripRef: DocumentReference,
  driverUid: string,
  direction: TransportDirection,
  tx?: Transaction,
): Promise<Set<string>> {
  const membersQuery = tripRef.collection("members");
  const needRideQuery = tripRef
    .collection("transportation")
    .where("direction", "==", direction)
    .where("status", "==", TransportationStatus.NeedTransportation);
  const [members, entries] = await Promise.all(
    tx === undefined
      ? [membersQuery.get(), needRideQuery.get()]
      : [tx.get(membersQuery), tx.get(needRideQuery)],
  );
  const memberUids = new Set(members.docs.map((doc) => doc.id));
  return new Set(
    entries.docs
      .map((doc) => doc.data()["uid"] as string)
      .filter((uid) => uid !== driverUid && memberUids.has(uid)),
  );
}

/** Who a driver can offer seats to, and whom they've offered them to. */
export async function getSeatOfferCandidates(
  driverUid: string,
  tripId: string,
  direction: TransportDirection,
): Promise<SeatOfferCandidates> {
  const tripRef = await getTripRefForMember(driverUid, tripId);
  const { data } = await getOfferingDriver(tripRef, driverUid, direction);
  const candidates = await getEligibleRiderUids(tripRef, driverUid, direction);
  return {
    candidateUids: [...candidates],
    offeredToUids: readStringArray(data["offeredToUids"]).filter((uid) =>
      candidates.has(uid),
    ),
  };
}

/**
 * Replaces the driver's seat offers for a direction. Newly offered members get
 * a `TransportOffer` notification. Runs in a transaction so a member's
 * concurrent decline or claim elsewhere can't be overwritten by a stale save.
 */
export async function setSeatOffer(
  driverUid: string,
  tripId: string,
  direction: TransportDirection,
  offeredToUids: string[],
): Promise<void> {
  const tripRef = await getTripRefForMember(driverUid, tripId);
  const unique = [...new Set(offeredToUids)];
  const previous = await getAdminFirestore().runTransaction(async (tx) => {
    const [{ data, ref }, eligible] = await Promise.all([
      getOfferingDriver(tripRef, driverUid, direction, tx),
      getEligibleRiderUids(tripRef, driverUid, direction, tx),
    ]);
    if (!unique.every((uid) => eligible.has(uid))) {
      throw new ValidationError(
        "Seats can only be offered to trip members who need a ride",
      );
    }
    tx.update(ref, {
      offeredToUids: unique,
      updatedAt: FieldValue.serverTimestamp(),
    });
    return new Set(readStringArray(data["offeredToUids"]));
  });

  const newlyOffered = unique.filter((uid) => !previous.has(uid));
  if (newlyOffered.length > 0) {
    try {
      await writeNotificationsForTransportOffer(
        tripId,
        DIRECTION_LABELS[direction],
        newlyOffered,
      );
    } catch {
      // A notification failure must never break the seat-offer update itself.
    }
  }
}
