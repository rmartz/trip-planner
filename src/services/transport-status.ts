import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { transportationEntryId } from "@/lib/firebase/schema/transportation";
import {
  MAX_TRANSPORT_SEAT_COUNT,
  type OwnTransportStatusInput,
} from "@/lib/trips/transport";
import {
  TransportationStatus,
  type TransportDirection,
} from "@/lib/types/transportation";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError, PlannerOnlyError, ValidationError } from "./errors";
import { getTripRefForMember } from "./lodging-overview";
import { recomputeTransportGapCount } from "./transportation";

function validateSeatCount(seatCount: number | undefined): number {
  if (
    seatCount === undefined ||
    !Number.isInteger(seatCount) ||
    seatCount < 1 ||
    seatCount > MAX_TRANSPORT_SEAT_COUNT
  ) {
    throw new ValidationError(
      `Seat count must be a whole number from 1 to ${String(MAX_TRANSPORT_SEAT_COUNT)}`,
    );
  }
  return seatCount;
}

function readStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

/**
 * Sets the member's own transport status for one direction. Offering seats
 * needs a seat count; a driver who stops offering seats sends their riders
 * back to needing a ride. Runs in a transaction so a rider claiming a seat at
 * the same moment can't be left in a car that no longer exists.
 */
export async function setOwnTransportStatus(
  uid: string,
  tripId: string,
  direction: TransportDirection,
  input: OwnTransportStatusInput,
): Promise<void> {
  const tripRef = await getTripRefForMember(uid, tripId);
  const transportRef = tripRef.collection("transportation");
  const isOffering = input.status === TransportationStatus.DrivingWithSeats;
  const seatCount = isOffering ? validateSeatCount(input.seatCount) : 0;
  const ownRef = transportRef.doc(transportationEntryId(uid, direction));

  await getAdminFirestore().runTransaction(async (tx) => {
    const [ownDoc, riders] = await Promise.all([
      tx.get(ownRef),
      tx.get(
        transportRef
          .where("direction", "==", direction)
          .where("ridingWithUid", "==", uid),
      ),
    ]);
    if (isOffering && riders.size > seatCount) {
      throw new ValidationError(
        `You already have ${String(riders.size)} riders in your car`,
      );
    }
    const wasOffering =
      ownDoc.data()?.["status"] === TransportationStatus.DrivingWithSeats;
    tx.set(ownRef, {
      direction,
      routeName: input.routeName?.trim() ?? "",
      status: input.status,
      uid,
      updatedAt: FieldValue.serverTimestamp(),
      ...(isOffering && {
        offeredToUids: wasOffering
          ? readStringArray(ownDoc.data()?.["offeredToUids"])
          : [],
        seatCount,
      }),
    });
    if (!isOffering) {
      for (const rider of riders.docs) {
        tx.set(rider.ref, {
          direction,
          routeName: "",
          status: TransportationStatus.NeedTransportation,
          uid: rider.data()["uid"] as string,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    }
  });
  await recomputeTransportGapCount(tripRef);
}

/**
 * Claims (`accept`) or gives up a seat in a driver's car for one direction.
 * Claiming needs the driver's offer and a free seat, in a transaction so two
 * riders can't take the same last seat. Declining withdraws the offer and, if
 * the member was riding with that driver, sends them back to needing a ride.
 */
export async function respondToSeatOffer(
  uid: string,
  tripId: string,
  direction: TransportDirection,
  driverUid: string,
  accept: boolean,
): Promise<void> {
  const tripRef = await getTripRefForMember(uid, tripId);
  const transportRef = tripRef.collection("transportation");
  const driverRef = transportRef.doc(
    transportationEntryId(driverUid, direction),
  );
  const ownRef = transportRef.doc(transportationEntryId(uid, direction));

  await getAdminFirestore().runTransaction(async (tx) => {
    const [driverDoc, ownDoc, riders] = await Promise.all([
      tx.get(driverRef),
      tx.get(ownRef),
      tx.get(
        transportRef
          .where("direction", "==", direction)
          .where("ridingWithUid", "==", driverUid),
      ),
    ]);
    const driver = driverDoc.data();
    const isOffered =
      driver?.["status"] === TransportationStatus.DrivingWithSeats &&
      readStringArray(driver["offeredToUids"]).includes(uid);
    const isRidingWithDriver = ownDoc.data()?.["ridingWithUid"] === driverUid;
    const base = { direction, routeName: "", uid };

    if (accept) {
      if (!isOffered) throw new NotFoundError("Seat offer not found");
      if (
        ownDoc.data()?.["status"] !== TransportationStatus.NeedTransportation
      ) {
        throw new ValidationError(
          "Only members who need a ride can claim a seat",
        );
      }
      const seatCount = (driver["seatCount"] as number | undefined) ?? 0;
      if (riders.size >= seatCount) {
        throw new ValidationError("This car is full");
      }
      tx.set(ownRef, {
        ...base,
        ridingWithUid: driverUid,
        status: TransportationStatus.RidingWith,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    if (!isOffered && !isRidingWithDriver) {
      throw new NotFoundError("Seat offer not found");
    }
    if (driverDoc.exists) {
      tx.update(driverRef, {
        offeredToUids: FieldValue.arrayRemove(uid),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    if (isRidingWithDriver) {
      tx.set(ownRef, {
        ...base,
        status: TransportationStatus.NeedTransportation,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  });
  await recomputeTransportGapCount(tripRef);
}

/**
 * Lets a Planner mark a non-account member as making their own way for one
 * direction; un-marking deletes the entry, returning them to "no reply".
 */
export async function setMemberSortedOwnTransport(
  plannerUid: string,
  tripId: string,
  direction: TransportDirection,
  memberId: string,
  sorted: boolean,
): Promise<void> {
  const tripRef = await getTripRefForMember(plannerUid, tripId);
  const [plannerDoc, memberDoc] = await Promise.all([
    tripRef.collection("members").doc(plannerUid).get(),
    tripRef.collection("nonAccountMembers").doc(memberId).get(),
  ]);
  if (plannerDoc.data()?.["role"] !== TripRole.Planner) {
    throw new PlannerOnlyError();
  }
  if (!memberDoc.exists) {
    throw new NotFoundError("Non-account member not found");
  }
  const ref = tripRef
    .collection("transportation")
    .doc(transportationEntryId(memberId, direction));
  // Un-marking returns the member to "no reply" rather than "needs a ride":
  // seats can't be offered to non-account members, so a need nobody can
  // fill would leave a gap that never closes.
  await (sorted
    ? ref.set({
        direction,
        routeName: "",
        status: TransportationStatus.FlyingOrOther,
        uid: memberId,
        updatedAt: FieldValue.serverTimestamp(),
      })
    : ref.delete());
  await recomputeTransportGapCount(tripRef);
}
