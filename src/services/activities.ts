import { FieldValue, type Timestamp } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import {
  activityToFirebase,
  firebaseToActivity,
} from "@/lib/firebase/schema/activity";
import { activityPollId } from "@/lib/polls/activity-poll";
import type {
  Activity,
  ActivityPin,
  ActivityProposalInput,
} from "@/lib/types/activity";
import { InterestVote } from "@/lib/types/interest-vote";
import type { PollOption } from "@/lib/types/poll";
import { TripRole } from "@/lib/types/trip";
import { MalformedActivityError, NotFoundError } from "./errors";
import { mergeBallotVotes, prepareActivityPollOptionUpsert } from "./polls";

export class ActivityEditForbiddenError extends Error {
  constructor() {
    super("Only the proposer or a Planner can edit this activity");
    this.name = "ActivityEditForbiddenError";
  }
}

export class ActivityPinForbiddenError extends Error {
  constructor() {
    super("Only a Planner can pin an activity");
    this.name = "ActivityPinForbiddenError";
  }
}

/** Optional proposal fields; an edit that omits one removes it. */
const OPTIONAL_PROPOSAL_FIELDS = [
  "costPerPerson",
  "description",
  "groupSize",
  "timeOfDaySlot",
  "transportationRequired",
] as const;

function createdAtMillis(value: unknown): number {
  return typeof value === "object" &&
    value !== null &&
    typeof (value as Partial<Timestamp>).toMillis === "function"
    ? (value as Timestamp).toMillis()
    : 0;
}

/** The trip's activities across its stops, oldest proposal first. */
export async function getActivitiesForTrip(
  tripId: string,
): Promise<Activity[]> {
  const db = getAdminFirestore();
  const activitiesSnapshot = await db
    .collectionGroup("activities")
    .where("tripId", "==", tripId)
    .get();

  const docs = [...activitiesSnapshot.docs].sort(
    (a, b) =>
      createdAtMillis(a.data()["createdAt"]) -
      createdAtMillis(b.data()["createdAt"]),
  );

  return docs.map((activityDoc) => {
    const stopId = activityDoc.ref.parent.parent?.id;
    if (!stopId) {
      throw new MalformedActivityError(activityDoc.id);
    }
    return firebaseToActivity(
      activityDoc.id,
      stopId,
      tripId,
      activityDoc.data(),
    );
  });
}

function stopRef(tripId: string, stopId: string) {
  return getAdminFirestore()
    .collection("trips")
    .doc(tripId)
    .collection("stops")
    .doc(stopId);
}

function activityPollOption(activityId: string, label: string): PollOption {
  return {
    optionId: activityId,
    label,
    subject: { type: "activity", id: activityId },
  };
}

/**
 * Creates an activity proposal on a stop, adds it as an option to the stop's
 * activity poll and records the proposer's Yes vote, all in one transaction, so
 * every proposal can be voted on and starts with its proposer's support.
 * Returns the new activity id.
 */
export async function createActivityProposal(
  uid: string,
  tripId: string,
  stopId: string,
  input: ActivityProposalInput,
): Promise<string> {
  const db = getAdminFirestore();
  const stop = stopRef(tripId, stopId);
  const activityRef = stop.collection("activities").doc();

  await db.runTransaction(async (transaction) => {
    const stopSnap = await transaction.get(stop);
    if (!stopSnap.exists) throw new NotFoundError(`Stop ${stopId} not found`);
    const upsertOption = await prepareActivityPollOptionUpsert(
      db,
      transaction,
      { tripId, stopId, uid },
    );
    transaction.set(activityRef, {
      ...activityToFirebase({ ...input, proposedBy: uid }, tripId),
      createdAt: FieldValue.serverTimestamp(),
    });
    upsertOption(activityPollOption(activityRef.id, input.name));
    mergeBallotVotes(db, transaction, {
      tripId,
      pollId: activityPollId(stopId),
      uid,
      votes: { [activityRef.id]: InterestVote.Yes },
    });
  });

  return activityRef.id;
}

/**
 * Replaces an activity's proposal fields and upserts its poll option, so the
 * label stays in step and an activity missing from the poll becomes votable.
 * Only the proposer or a Planner may edit. Pinning is left untouched.
 */
export async function updateActivityProposal(
  uid: string,
  role: TripRole,
  tripId: string,
  stopId: string,
  activityId: string,
  input: ActivityProposalInput,
): Promise<void> {
  const db = getAdminFirestore();
  const activityRef = stopRef(tripId, stopId)
    .collection("activities")
    .doc(activityId);

  await db.runTransaction(async (transaction) => {
    const activitySnap = await transaction.get(activityRef);
    if (!activitySnap.exists) {
      throw new NotFoundError(`Activity ${activityId} not found`);
    }
    const proposedBy = activitySnap.data()?.["proposedBy"] as unknown;
    if (role !== TripRole.Planner && proposedBy !== uid) {
      throw new ActivityEditForbiddenError();
    }
    const upsertOption = await prepareActivityPollOptionUpsert(
      db,
      transaction,
      { tripId, stopId, uid },
    );

    const removals = Object.fromEntries(
      OPTIONAL_PROPOSAL_FIELDS.filter(
        (field) => input[field] === undefined,
      ).map((field) => [field, FieldValue.delete()]),
    );
    transaction.update(activityRef, {
      ...removals,
      ...activityToFirebase(input, tripId),
    });
    upsertOption(activityPollOption(activityId, input.name));
  });
}

/**
 * Pins, re-slots or unpins an activity. Only a Planner may. A pin without a
 * slot clears any earlier slot; unpinning clears both fields.
 */
export async function setActivityPin(
  role: TripRole,
  tripId: string,
  stopId: string,
  activityId: string,
  pin: ActivityPin,
): Promise<void> {
  if (role !== TripRole.Planner) throw new ActivityPinForbiddenError();
  const db = getAdminFirestore();
  const activityRef = stopRef(tripId, stopId)
    .collection("activities")
    .doc(activityId);

  await db.runTransaction(async (transaction) => {
    const activitySnap = await transaction.get(activityRef);
    if (!activitySnap.exists) {
      throw new NotFoundError(`Activity ${activityId} not found`);
    }
    transaction.update(activityRef, {
      pinned: pin.pinned ? true : FieldValue.delete(),
      pinnedSlot:
        pin.pinned && pin.slot !== undefined ? pin.slot : FieldValue.delete(),
    });
  });
}
