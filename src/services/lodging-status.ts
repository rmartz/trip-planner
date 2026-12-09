import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { LodgingStatus } from "@/lib/types/lodging";
import {
  MAX_LODGING_GUEST_COUNT,
  type OwnLodgingStatusInput,
} from "@/lib/trips/lodging";
import { NotFoundError } from "./errors";
import {
  getTripRefForMember,
  recomputeLodgingGapCount,
} from "./lodging-overview";

async function getStopLodging(uid: string, tripId: string, stopId: string) {
  const tripRef = await getTripRefForMember(uid, tripId);
  const stopRef = tripRef.collection("stops").doc(stopId);
  const stopDoc = await stopRef.get();
  if (!stopDoc.exists) {
    throw new NotFoundError("Stop not found");
  }
  return { lodgingRef: stopRef.collection("lodging"), stopRef, tripRef };
}

function readInvitedUids(data: FirebaseFirestore.DocumentData | undefined) {
  const invitedUids = data?.["invitedUids"] as unknown;
  return Array.isArray(invitedUids)
    ? invitedUids.filter((id): id is string => typeof id === "string")
    : [];
}

/**
 * Sets the member's own lodging status for the stop. Hosting needs a guest
 * count; leaving hosting sends the host's guests back to needing a place.
 */
export async function setOwnLodgingStatus(
  uid: string,
  tripId: string,
  stopId: string,
  input: OwnLodgingStatusInput,
): Promise<void> {
  const { lodgingRef, stopRef, tripRef } = await getStopLodging(
    uid,
    tripId,
    stopId,
  );
  const [ownDoc, guests] = await Promise.all([
    lodgingRef.doc(uid).get(),
    lodgingRef.where("sharingWithUid", "==", uid).get(),
  ]);

  const isHosting = input.status === LodgingStatus.SecuredCapacity;
  const { guestCount } = input;
  if (isHosting) {
    if (
      guestCount === undefined ||
      !Number.isInteger(guestCount) ||
      guestCount < 1 ||
      guestCount > MAX_LODGING_GUEST_COUNT
    ) {
      throw new Error(
        `Guest count must be a whole number from 1 to ${String(MAX_LODGING_GUEST_COUNT)}`,
      );
    }
    if (guests.size > guestCount) {
      throw new Error(
        `You already have ${String(guests.size)} guests sharing with you`,
      );
    }
  }

  const wasHosting =
    ownDoc.data()?.["status"] === LodgingStatus.SecuredCapacity;
  const batch = getAdminFirestore().batch();
  batch.set(lodgingRef.doc(uid), {
    status: input.status,
    updatedAt: FieldValue.serverTimestamp(),
    ...(isHosting && {
      guestCount,
      invitedUids: wasHosting ? readInvitedUids(ownDoc.data()) : [],
    }),
  });
  if (!isHosting) {
    for (const guest of guests.docs) {
      batch.set(guest.ref, {
        status: LodgingStatus.NeedLodging,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  }
  await batch.commit();
  await recomputeLodgingGapCount(tripRef, stopRef);
}

/**
 * Accepts or declines a host's lodging offer. Accepting shares with the host
 * while they have a spare bed; declining withdraws the invitation and, if the
 * member was staying with that host, sends them back to needing a place.
 */
export async function respondToLodgingOffer(
  uid: string,
  tripId: string,
  stopId: string,
  hostUid: string,
  accept: boolean,
): Promise<void> {
  const { lodgingRef, stopRef, tripRef } = await getStopLodging(
    uid,
    tripId,
    stopId,
  );
  const [hostDoc, ownDoc, guests] = await Promise.all([
    lodgingRef.doc(hostUid).get(),
    lodgingRef.doc(uid).get(),
    lodgingRef.where("sharingWithUid", "==", hostUid).get(),
  ]);

  const host = hostDoc.data();
  if (
    host?.["status"] !== LodgingStatus.SecuredCapacity ||
    !readInvitedUids(host).includes(uid)
  ) {
    throw new NotFoundError("Offer not found");
  }

  if (accept) {
    if (ownDoc.data()?.["status"] !== LodgingStatus.NeedLodging) {
      throw new Error("Only members who need a place can accept an offer");
    }
    const guestCount = (host["guestCount"] as number | undefined) ?? 0;
    if (guests.size >= guestCount) {
      throw new Error("This offer is full");
    }
    await lodgingRef.doc(uid).set({
      sharingWithUid: hostUid,
      status: LodgingStatus.SharingWith,
      updatedAt: FieldValue.serverTimestamp(),
    });
  } else {
    const batch = getAdminFirestore().batch();
    batch.update(lodgingRef.doc(hostUid), {
      invitedUids: FieldValue.arrayRemove(uid),
      updatedAt: FieldValue.serverTimestamp(),
    });
    // Declining the host you're staying with gives the bed back.
    if (ownDoc.data()?.["sharingWithUid"] === hostUid) {
      batch.set(lodgingRef.doc(uid), {
        status: LodgingStatus.NeedLodging,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }
  await recomputeLodgingGapCount(tripRef, stopRef);
}
