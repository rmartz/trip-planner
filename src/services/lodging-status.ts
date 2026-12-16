import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { LodgingStatus } from "@/lib/types/lodging";
import {
  MAX_LODGING_GUEST_COUNT,
  type OwnLodgingStatusInput,
} from "@/lib/trips/lodging";
import { NotFoundError, ValidationError } from "./errors";
import {
  LODGING_NOTIFICATION_TITLES,
  notifyLodgingChange,
} from "./lodging-notifications";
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

function validateGuestCount(guestCount: number | undefined): number {
  if (
    guestCount === undefined ||
    !Number.isInteger(guestCount) ||
    guestCount < 1 ||
    guestCount > MAX_LODGING_GUEST_COUNT
  ) {
    throw new ValidationError(
      `Guest count must be a whole number from 1 to ${String(MAX_LODGING_GUEST_COUNT)}`,
    );
  }
  return guestCount;
}

/**
 * Sets the member's own lodging status for the stop. Hosting needs a guest
 * count; leaving hosting sends the host's guests back to needing a place,
 * withdraws the host's pending invitations, and notifies both. Runs in a transaction so a guest accepting at the same moment
 * can't be left staying with someone who no longer hosts.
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
  const isHosting = input.status === LodgingStatus.SecuredCapacity;
  const guestCount = isHosting ? validateGuestCount(input.guestCount) : 0;

  const { formerHostUid, releasedGuestUids, withdrawnInviteUids } =
    await getAdminFirestore().runTransaction(async (tx) => {
      const [ownDoc, guests] = await Promise.all([
        tx.get(lodgingRef.doc(uid)),
        tx.get(lodgingRef.where("sharingWithUid", "==", uid)),
      ]);
      if (isHosting && guests.size > guestCount) {
        throw new ValidationError(
          `You already have ${String(guests.size)} guests sharing with you`,
        );
      }

      const own = ownDoc.data();
      const wasHosting = own?.["status"] === LodgingStatus.SecuredCapacity;
      // A guest who changes their own status has left the host they stayed
      // with (the route never sets SharingWith), so that host is told.
      const previousHostUid =
        own?.["status"] === LodgingStatus.SharingWith
          ? (own["sharingWithUid"] as string | undefined)
          : undefined;
      // An invitation is still pending only while the invitee needs a place:
      // the same rule the host's guest picker shows (getLodgingInviteeCandidates).
      // Reads go before the writes below, as transactions require.
      const inviteeDocs =
        wasHosting && !isHosting
          ? await Promise.all(
              readInvitedUids(own).map((id) => tx.get(lodgingRef.doc(id))),
            )
          : [];
      const pendingInviteUids = inviteeDocs
        .filter((doc) => doc.data()?.["status"] === LodgingStatus.NeedLodging)
        .map((doc) => doc.id);
      tx.set(lodgingRef.doc(uid), {
        status: input.status,
        updatedAt: FieldValue.serverTimestamp(),
        ...(isHosting && {
          guestCount,
          invitedUids: wasHosting ? readInvitedUids(own) : [],
        }),
      });
      if (!isHosting) {
        for (const guest of guests.docs) {
          tx.set(guest.ref, {
            status: LodgingStatus.NeedLodging,
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      }
      return {
        formerHostUid: previousHostUid,
        releasedGuestUids: isHosting ? [] : guests.docs.map((g) => g.id),
        // Invited members still waiting on this host lose their invitation
        // when the host stops hosting, so they're told too.
        withdrawnInviteUids: pendingInviteUids,
      };
    });
  await recomputeLodgingGapCount(tripRef, stopRef);
  await notifyLodgingChange(
    tripId,
    stopRef,
    uid,
    releasedGuestUids,
    LODGING_NOTIFICATION_TITLES.hostStopped,
  );
  await notifyLodgingChange(
    tripId,
    stopRef,
    uid,
    withdrawnInviteUids,
    LODGING_NOTIFICATION_TITLES.hostWithdrewInvite,
  );
  await notifyLodgingChange(
    tripId,
    stopRef,
    uid,
    formerHostUid !== undefined ? [formerHostUid] : [],
    LODGING_NOTIFICATION_TITLES.left,
  );
}

/**
 * Accepts or declines a host's lodging offer, in a transaction so two guests
 * can't take the same last bed. Accepting needs an invitation and a free bed;
 * declining withdraws the invitation and, if the member was staying with that
 * host, sends them back to needing a place. The host is notified either way.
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

  const wasStayingWithHost = await getAdminFirestore().runTransaction(
    async (tx) => {
      const [hostDoc, ownDoc, guests] = await Promise.all([
        tx.get(lodgingRef.doc(hostUid)),
        tx.get(lodgingRef.doc(uid)),
        tx.get(lodgingRef.where("sharingWithUid", "==", hostUid)),
      ]);
      const host = hostDoc.data();
      const isInvited =
        host?.["status"] === LodgingStatus.SecuredCapacity &&
        readInvitedUids(host).includes(uid);
      const isStayingWithHost = ownDoc.data()?.["sharingWithUid"] === hostUid;

      if (accept) {
        if (!isInvited) {
          throw new NotFoundError("Offer not found");
        }
        if (ownDoc.data()?.["status"] !== LodgingStatus.NeedLodging) {
          throw new ValidationError(
            "Only members who need a place can accept an offer",
          );
        }
        const guestCount = (host["guestCount"] as number | undefined) ?? 0;
        if (guests.size >= guestCount) {
          throw new ValidationError("This offer is full");
        }
        tx.set(lodgingRef.doc(uid), {
          sharingWithUid: hostUid,
          status: LodgingStatus.SharingWith,
          updatedAt: FieldValue.serverTimestamp(),
        });
        // Writing the host doc makes two guests accepting at once conflict on a
        // document both transactions read, so only one can take the last bed.
        tx.update(lodgingRef.doc(hostUid), {
          updatedAt: FieldValue.serverTimestamp(),
        });
        return false;
      }

      // A guest can always leave the host they're staying with, even after the
      // host has since edited their invitation list.
      if (!isInvited && !isStayingWithHost) {
        throw new NotFoundError("Offer not found");
      }
      if (hostDoc.exists) {
        tx.update(lodgingRef.doc(hostUid), {
          invitedUids: FieldValue.arrayRemove(uid),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      if (isStayingWithHost) {
        tx.set(lodgingRef.doc(uid), {
          status: LodgingStatus.NeedLodging,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      return isStayingWithHost;
    },
  );
  await recomputeLodgingGapCount(tripRef, stopRef);
  await notifyLodgingChange(
    tripId,
    stopRef,
    uid,
    [hostUid],
    accept
      ? LODGING_NOTIFICATION_TITLES.accepted
      : wasStayingWithHost
        ? LODGING_NOTIFICATION_TITLES.left
        : LODGING_NOTIFICATION_TITLES.declined,
  );
}
