import { getAdminFirestore } from "@/lib/firebase/admin";
import { firebaseToTransportationEntry } from "@/lib/firebase/schema/transportation";
import {
  computeTransportSummary,
  countRiders,
  type TransportDirectionSummary,
} from "@/lib/trips/transport";
import {
  TRANSPORT_DIRECTIONS,
  type TransportationEntry,
  TransportationStatus,
} from "@/lib/types/transportation";
import { TripRole } from "@/lib/types/trip";
import { PlannerOnlyError } from "./errors";
import { getTripRefForMember } from "./lodging-overview";

type DocumentReference = FirebaseFirestore.DocumentReference;

/** Direction-keyed entries for the trip; legacy leg-keyed docs are skipped. */
export async function getTransportationEntriesForTrip(
  tripId: string,
): Promise<TransportationEntry[]> {
  const snapshot = await getAdminFirestore()
    .collection("trips")
    .doc(tripId)
    .collection("transportation")
    .get();
  return snapshot.docs
    .map((doc) => firebaseToTransportationEntry(doc.id, doc.data()))
    .filter((entry): entry is TransportationEntry => entry !== undefined);
}

/** Account and non-account member ids: everyone transport demand counts. */
async function getTripMemberIds(tripRef: DocumentReference) {
  const [members, nonAccountMembers] = await Promise.all([
    tripRef.collection("members").get(),
    tripRef.collection("nonAccountMembers").get(),
  ]);
  return {
    memberIds: [...members.docs, ...nonAccountMembers.docs].map(
      (doc) => doc.id,
    ),
    nonAccountMemberIds: nonAccountMembers.docs.map((doc) => doc.id),
  };
}

/** Recomputes the trip's `transportGapCount`: both directions' gaps summed. */
export async function recomputeTransportGapCount(
  tripRef: DocumentReference,
): Promise<void> {
  const [{ memberIds }, entries] = await Promise.all([
    getTripMemberIds(tripRef),
    getTransportationEntriesForTrip(tripRef.id),
  ]);
  const transportGapCount = TRANSPORT_DIRECTIONS.reduce(
    (total, direction) =>
      total + computeTransportSummary(direction, memberIds, entries).gapCount,
    0,
  );
  await tripRef.update({ transportGapCount });
}

export interface MemberTransport {
  entries: TransportationEntry[];
  /**
   * Free (spare) seats per seat-offering entry the member can see, keyed by
   * entry id: the visible drivers', plus the member's own while they offer
   * seats.
   */
  seatsLeftByEntryId: Record<string, number>;
}

/**
 * What a member sees: their own entries, plus the drivers who offered them a
 * seat (while they need a ride) or whose car they're riding in, with each
 * driver's free seats.
 */
export async function getTransportForMember(
  uid: string,
  tripId: string,
): Promise<MemberTransport> {
  await getTripRefForMember(uid, tripId);
  const entries = await getTransportationEntriesForTrip(tripId);
  const own = entries.filter((entry) => entry.uid === uid);
  const visibleDrivers = entries.filter((driver) => {
    if (driver.status !== TransportationStatus.DrivingWithSeats) return false;
    const mine = own.find((entry) => entry.direction === driver.direction);
    return (
      mine?.ridingWithUid === driver.uid ||
      (mine?.status === TransportationStatus.NeedTransportation &&
        (driver.offeredToUids ?? []).includes(uid))
    );
  });
  return {
    // Other members' offers stay private: a driver's entry shows only
    // whether this member was offered a seat.
    entries: [
      ...own,
      ...visibleDrivers.map((driver) => ({
        ...driver,
        offeredToUids: (driver.offeredToUids ?? []).filter((id) => id === uid),
      })),
    ],
    seatsLeftByEntryId: Object.fromEntries(
      [
        ...own.filter(
          (entry) => entry.status === TransportationStatus.DrivingWithSeats,
        ),
        ...visibleDrivers,
      ].map((driver) => [
        driver.entryId,
        Math.max(
          0,
          (driver.seatCount ?? 0) -
            countRiders(
              driver.uid,
              entries.filter((entry) => entry.direction === driver.direction),
            ),
        ),
      ]),
    ),
  };
}

export interface TransportOverview {
  directions: TransportDirectionSummary[];
  entries: TransportationEntry[];
  nonAccountMemberIds: string[];
}

/** Demand and supply for both directions, with every entry. Planners only. */
export async function getTransportOverview(
  uid: string,
  tripId: string,
): Promise<TransportOverview> {
  const tripRef = await getTripRefForMember(uid, tripId);
  const memberDoc = await tripRef.collection("members").doc(uid).get();
  if (memberDoc.data()?.["role"] !== TripRole.Planner) {
    throw new PlannerOnlyError();
  }
  const [{ memberIds, nonAccountMemberIds }, entries] = await Promise.all([
    getTripMemberIds(tripRef),
    getTransportationEntriesForTrip(tripId),
  ]);
  return {
    directions: TRANSPORT_DIRECTIONS.map((direction) =>
      computeTransportSummary(direction, memberIds, entries),
    ),
    entries,
    nonAccountMemberIds,
  };
}
