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
 * Updates the driver's seat offers for a direction. Newly offered members get
 * a `TransportOffer` notification.
 *
 * With `previousOfferedToUids` (the list the driver's picker started from),
 * only the driver's own changes are applied to the current list, so a member
 * who declined after the picker loaded stays declined. Without it, the list
 * is replaced outright.
 */
export async function setSeatOffer(
  driverUid: string,
  tripId: string,
  direction: TransportDirection,
  offeredToUids: string[],
  previousOfferedToUids?: string[],
): Promise<void> {
  const tripRef = await getTripRefForMember(driverUid, tripId);
  const wanted = new Set(offeredToUids);
  const { previous, unique } = await getAdminFirestore().runTransaction(
    async (tx) => {
      const [{ data, ref }, eligible] = await Promise.all([
        getOfferingDriver(tripRef, driverUid, direction, tx),
        getEligibleRiderUids(tripRef, driverUid, direction, tx),
      ]);
      const current = readStringArray(data["offeredToUids"]);
      const base = new Set(previousOfferedToUids ?? current);
      const added = [...wanted].filter((uid) => !base.has(uid));
      if (!added.every((uid) => eligible.has(uid))) {
        throw new ValidationError(
          "Seats can only be offered to trip members who need a ride",
        );
      }
      const next = [
        ...new Set([
          ...current.filter((uid) => !base.has(uid) || wanted.has(uid)),
          ...added,
        ]),
      ];
      tx.update(ref, {
        offeredToUids: next,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { previous: new Set(current), unique: next };
    },
  );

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
