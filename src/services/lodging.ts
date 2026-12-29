import { FieldValue } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { firebaseToLodging } from "@/lib/firebase/schema/lodging";
import { LodgingStatus } from "@/lib/types/lodging";
import type { LodgingRecord } from "@/lib/types/lodging";
import { TripRole } from "@/lib/types/trip";
import { countAcceptedGuests } from "@/lib/trips/lodging";
import { NotFoundError, PlannerOnlyError } from "./errors";
import { getLegMemberRole } from "./legs";
import { needsPlace } from "./lodging-invitations";
import {
  getTripRefForMember,
  recomputeLodgingGapCount,
} from "./lodging-overview";
import { writeNotificationsForLodgingOffer } from "./notify-offer";

export interface LodgingInviteeCandidates {
  candidateUids: string[];
  invitedUids: string[];
}

/**
 * Lets a Planner mark a non-account member as having sorted their own lodging
 * for the stop; un-marking deletes the entry, returning them to "no reply".
 */
export async function setMemberSortedOwnLodging(
  plannerUid: string,
  tripId: string,
  stopId: string,
  memberId: string,
  sortedOwn: boolean,
): Promise<void> {
  const role = await getLegMemberRole(plannerUid, tripId);
  if (role !== TripRole.Planner) {
    throw new PlannerOnlyError();
  }

  const db = getAdminFirestore();
  const tripRef = db.collection("trips").doc(tripId);

  const nonAccountMemberDoc = await tripRef
    .collection("nonAccountMembers")
    .doc(memberId)
    .get();
  if (!nonAccountMemberDoc.exists) {
    throw new NotFoundError("Member not found in non-account members");
  }

  const stopRef = tripRef.collection("stops").doc(stopId);
  const stopDoc = await stopRef.get();
  if (!stopDoc.exists) {
    throw new NotFoundError("Stop not found");
  }
  const lodgingRef = stopRef.collection("lodging").doc(memberId);

  // Un-marking returns the member to "no reply" rather than "need a place":
  // hosts can only invite account members, so a need nobody can fill would
  // leave a gap that never closes. Transport does the same.
  await (sortedOwn
    ? lodgingRef.set(
        {
          status: LodgingStatus.SecuredPrivate,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      )
    : lodgingRef.delete());
  await recomputeLodgingGapCount(tripRef, stopRef);
}

export async function getLodgingForStop(
  uid: string,
  tripId: string,
  stopId: string,
): Promise<LodgingRecord[]> {
  const tripRef = await getTripRefForMember(uid, tripId);
  const stopRef = tripRef.collection("stops").doc(stopId);
  const stopDoc = await stopRef.get();
  if (!stopDoc.exists) {
    throw new NotFoundError("Stop not found");
  }

  const lodgingRef = stopRef.collection("lodging");
  const ownDoc = await lodgingRef.doc(uid).get();

  if (!ownDoc.exists) {
    return [];
  }

  const ownRecord = firebaseToLodging(uid, stopId, ownDoc.data() ?? {});

  if (
    ownRecord.status === LodgingStatus.SharingWith &&
    ownRecord.sharingWithUid !== undefined
  ) {
    const hostDoc = await lodgingRef.doc(ownRecord.sharingWithUid).get();
    return hostDoc.exists
      ? [ownRecord, firebaseToLodging(hostDoc.id, stopId, hostDoc.data() ?? {})]
      : [ownRecord];
  }

  if (ownRecord.status === LodgingStatus.SecuredCapacity) {
    const guestsSnapshot = await lodgingRef
      .where("status", "==", LodgingStatus.SharingWith)
      .get();
    const guests = guestsSnapshot.docs.map((doc) =>
      firebaseToLodging(doc.id, stopId, doc.data()),
    );
    // The host also gets the records of the guests staying with them, so
    // their page can list who they are.
    return [
      {
        ...ownRecord,
        freeBedCount: Math.max(
          0,
          (ownRecord.guestCount ?? 0) - countAcceptedGuests(uid, guests),
        ),
      },
      ...guests.filter((guest) => guest.sharingWithUid === uid),
    ];
  }

  if (ownRecord.status !== LodgingStatus.NeedLodging) {
    return [ownRecord];
  }

  const invitedSnapshot = await lodgingRef
    .where("status", "==", LodgingStatus.SecuredCapacity)
    .where("invitedUids", "array-contains", uid)
    .get();
  if (invitedSnapshot.docs.length === 0) {
    return [ownRecord];
  }

  const guestsSnapshot = await lodgingRef
    .where("status", "==", LodgingStatus.SharingWith)
    .get();
  const guests = guestsSnapshot.docs.map((doc) =>
    firebaseToLodging(doc.id, stopId, doc.data()),
  );

  const invitedRecords = invitedSnapshot.docs.map((doc) => {
    const host = firebaseToLodging(doc.id, stopId, doc.data());
    return {
      ...host,
      freeBedCount: Math.max(
        0,
        (host.guestCount ?? 0) - countAcceptedGuests(host.uid, guests),
      ),
    };
  });

  return [ownRecord, ...invitedRecords];
}

export async function getLodgingInviteeCandidates(
  hostUid: string,
  tripId: string,
  stopId: string,
): Promise<LodgingInviteeCandidates> {
  const tripRef = await getTripRefForMember(hostUid, tripId);
  const stopRef = tripRef.collection("stops").doc(stopId);
  const hostData = await getInviteableHostData(hostUid, stopRef);
  const candidateUids = await getEligibleInviteeUids(hostUid, tripRef, stopRef);

  return {
    candidateUids: Array.from(candidateUids),
    invitedUids: getFilteredInvitedUids(hostData, candidateUids),
  };
}

export async function setLodgingInvitees(
  hostUid: string,
  tripId: string,
  stopId: string,
  invitedUids: string[],
): Promise<void> {
  const tripRef = await getTripRefForMember(hostUid, tripId);
  const stopRef = tripRef.collection("stops").doc(stopId);
  const hostData = await getInviteableHostData(hostUid, stopRef);
  const previousInvitedUids = new Set(getInvitedUidsFromHostData(hostData));

  const uniqueInvitedUidSet = new Set(invitedUids);
  const uniqueInvitedUids = Array.from(uniqueInvitedUidSet);
  const eligibleInviteeUids = await getEligibleInviteeUids(
    hostUid,
    tripRef,
    stopRef,
  );

  if (
    !uniqueInvitedUids.every((inviteeUid) =>
      eligibleInviteeUids.has(inviteeUid),
    )
  ) {
    throw new Error(
      "All invited guests must be trip members who need lodging for this stop.",
    );
  }

  await stopRef.collection("lodging").doc(hostUid).update({
    invitedUids: uniqueInvitedUids,
    updatedAt: FieldValue.serverTimestamp(),
  });

  const newlyInvitedUids = uniqueInvitedUids.filter(
    (inviteeUid) => !previousInvitedUids.has(inviteeUid),
  );
  if (newlyInvitedUids.length > 0) {
    const stopSnap = await stopRef.get();
    const stopName = (stopSnap.data()?.["name"] as string | undefined) ?? "";
    try {
      await writeNotificationsForLodgingOffer(
        tripId,
        stopName,
        newlyInvitedUids,
      );
    } catch {
      // A notification failure must never break the invitee update itself.
    }
  }
}

async function getEligibleInviteeUids(
  hostUid: string,
  tripRef: FirebaseFirestore.DocumentReference,
  stopRef: FirebaseFirestore.DocumentReference,
): Promise<Set<string>> {
  const [membersSnapshot, lodgingSnapshot] = await Promise.all([
    tripRef.collection("members").get(),
    stopRef.collection("lodging").get(),
  ]);

  const lodgingStatusByUid = new Map(
    lodgingSnapshot.docs.map((doc) => [
      doc.id,
      doc.data()["status"] as string | undefined,
    ]),
  );

  return new Set(
    membersSnapshot.docs
      .filter((doc) => doc.id !== hostUid)
      .filter((doc) => needsPlace(lodgingStatusByUid.get(doc.id)))
      .map((doc) => doc.id),
  );
}

async function getInviteableHostData(
  hostUid: string,
  stopRef: FirebaseFirestore.DocumentReference,
) {
  const hostDoc = await stopRef.collection("lodging").doc(hostUid).get();
  if (!hostDoc.exists) {
    throw new NotFoundError("Lodging record not found for this host.");
  }

  const hostData = hostDoc.data() ?? {};
  const hostStatus = hostData["status"] as string | undefined;
  if (hostStatus !== LodgingStatus.SecuredCapacity) {
    throw new Error("Only hosts with secured capacity can invite guests.");
  }

  return hostData;
}

function getInvitedUidsFromHostData(
  hostData: Record<string, unknown>,
): string[] {
  const invitedUids = hostData["invitedUids"];

  if (
    !Array.isArray(invitedUids) ||
    !invitedUids.every((inviteeUid): inviteeUid is string => {
      return typeof inviteeUid === "string";
    })
  ) {
    return [];
  }

  return invitedUids;
}

function getFilteredInvitedUids(
  hostData: Record<string, unknown>,
  candidateUids: Set<string>,
): string[] {
  return getInvitedUidsFromHostData(hostData).filter((inviteeUid) =>
    candidateUids.has(inviteeUid),
  );
}
