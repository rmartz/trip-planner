import { randomBytes } from "crypto";
import { getAdminFirestore } from "@/lib/firebase/admin";
import {
  firebaseToTrip,
  stopToFirebase,
  tripMemberToFirebase,
  tripToFirebase,
} from "@/lib/firebase/schema/trip";
import { TripRole } from "@/lib/types/trip";
import type { Trip } from "@/lib/types/trip";

export async function getTripById(tripId: string): Promise<Trip | undefined> {
  const db = getAdminFirestore();
  const doc = await db.collection("trips").doc(tripId).get();
  if (!doc.exists) return undefined;
  return firebaseToTrip(doc.id, doc.data() ?? {});
}

export async function getTripMemberUids(tripId: string): Promise<string[]> {
  const db = getAdminFirestore();
  const snapshot = await db
    .collection("trips")
    .doc(tripId)
    .collection("members")
    .get();
  return [...new Set(snapshot.docs.map((doc) => doc.id).filter(Boolean))];
}

/**
 * Everyone who can share an expense: account members plus non-account
 * members (by `nonAccountMemberId`). Unlike `getMembersForTrip`, it skips the
 * display-name lookups.
 */
export async function getTripParticipantIds(tripId: string): Promise<string[]> {
  const db = getAdminFirestore();
  const tripRef = db.collection("trips").doc(tripId);
  const [members, nonAccountMembers] = await Promise.all([
    tripRef.collection("members").get(),
    tripRef.collection("nonAccountMembers").get(),
  ]);
  return [
    ...new Set(
      [...members.docs, ...nonAccountMembers.docs]
        .map((doc) => doc.id)
        .filter(Boolean),
    ),
  ];
}

export async function getTripMemberRole(
  tripId: string,
  uid: string,
): Promise<TripRole | undefined> {
  const db = getAdminFirestore();
  const memberDoc = await db
    .collection("trips")
    .doc(tripId)
    .collection("members")
    .doc(uid)
    .get();

  if (!memberDoc.exists) return undefined;
  return (memberDoc.data()?.["role"] as TripRole | undefined) ?? TripRole.Guest;
}

export async function getTripsForUser(uid: string): Promise<Trip[]> {
  const db = getAdminFirestore();
  const memberDocs = await db
    .collectionGroup("members")
    .where("uid", "==", uid)
    .get();

  const tripRefs = memberDocs.docs.flatMap((doc) =>
    doc.ref.parent.parent ? [doc.ref.parent.parent] : [],
  );

  if (tripRefs.length === 0) {
    return [];
  }

  const tripDocs = await db.getAll(...tripRefs);
  return tripDocs.flatMap((tripDoc) =>
    tripDoc.exists ? [firebaseToTrip(tripDoc.id, tripDoc.data() ?? {})] : [],
  );
}

export async function createTripForUser(
  uid: string,
  name: string,
  startDate: Date,
  endDate: Date,
): Promise<string> {
  if (!name.trim()) throw new Error("name is required");
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()))
    throw new Error("startDate and endDate must be valid dates");
  if (startDate > endDate)
    throw new Error("startDate must be before or equal to endDate");

  const db = getAdminFirestore();
  const tripRef = db.collection("trips").doc();
  const memberRef = tripRef.collection("members").doc(uid);
  // MVP trips are single-destination: every trip gets exactly one stop, which
  // lodging, schedules and expenses hang off (see useTripStop).
  const stopRef = tripRef.collection("stops").doc();

  const now = new Date();
  const memberUids = [uid];
  const batch = db.batch();
  batch.set(
    tripRef,
    tripToFirebase({
      name,
      startDate,
      endDate,
      createdAt: now,
      createdBy: uid,
      inviteToken: randomBytes(8).toString("base64url"),
      memberUids,
    }),
  );
  batch.set(
    memberRef,
    tripMemberToFirebase({
      uid,
      role: TripRole.Planner,
      joinedAt: now,
      memberUids,
    }),
  );
  batch.set(
    stopRef,
    stopToFirebase({ name, startDate, endDate, order: 0, memberUids }),
  );
  await batch.commit();

  return tripRef.id;
}
