import {
  FieldValue,
  type Firestore,
  type Transaction,
} from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import {
  firebaseToPoll,
  firebaseToYesMaybeNoBallot,
  pollToFirebase,
  yesMaybeNoBallotToFirebase,
} from "@/lib/firebase/schema/poll";
import { ACTIVITY_POLL_TITLE, activityPollId } from "@/lib/polls/activity-poll";
import { tallyYesMaybeNo } from "@/lib/polls/tally";
import type { InterestVote } from "@/lib/types/interest-vote";
import {
  PollBallotType,
  type PollOption,
  PollStatus,
  type PollWithTally,
} from "@/lib/types/poll";
import { NotFoundError } from "./errors";

export { activityPollId };

export class PollClosedError extends Error {
  constructor(pollId: string) {
    super(`Poll ${pollId} is closed`);
    this.name = "PollClosedError";
  }
}

export class UnknownPollOptionError extends Error {
  constructor(optionId: string) {
    super(`Option ${optionId} is not on this poll`);
    this.name = "UnknownPollOptionError";
  }
}

function pollsCollection(db: Firestore, tripId: string) {
  return db.collection("trips").doc(tripId).collection("polls");
}

/**
 * Inside `transaction`, adds an activity's option to its stop's poll, creating
 * the poll on first use. Reads happen before writes, as transactions require,
 * so callers must not have written in `transaction` yet.
 */
export async function addActivityPollOption(
  db: Firestore,
  transaction: Transaction,
  args: { tripId: string; stopId: string; uid: string; option: PollOption },
): Promise<void> {
  const pollRef = pollsCollection(db, args.tripId).doc(
    activityPollId(args.stopId),
  );
  const pollSnap = await transaction.get(pollRef);
  if (!pollSnap.exists) {
    transaction.set(pollRef, {
      ...pollToFirebase({
        title: ACTIVITY_POLL_TITLE,
        ballotType: PollBallotType.YesMaybeNo,
        status: PollStatus.Open,
        options: [args.option],
        createdBy: args.uid,
      }),
      createdAt: FieldValue.serverTimestamp(),
    });
    return;
  }
  const poll = firebaseToPoll(pollSnap.id, args.tripId, pollSnap.data() ?? {});
  transaction.update(pollRef, {
    options: pollToFirebase({
      ...poll,
      options: [...poll.options, args.option],
    }).options,
  });
}

/**
 * Reads an activity poll for `transaction`; returns a writer that relabels one
 * option. Split so the caller can finish its own reads first.
 */
export async function prepareActivityPollRelabel(
  db: Firestore,
  transaction: Transaction,
  args: { tripId: string; stopId: string },
): Promise<(optionId: string, label: string) => void> {
  const pollRef = pollsCollection(db, args.tripId).doc(
    activityPollId(args.stopId),
  );
  const pollSnap = await transaction.get(pollRef);
  return (optionId, label) => {
    if (!pollSnap.exists) return;
    const poll = firebaseToPoll(
      pollSnap.id,
      args.tripId,
      pollSnap.data() ?? {},
    );
    const options = poll.options.map((option) =>
      option.optionId === optionId ? { ...option, label } : option,
    );
    transaction.update(pollRef, {
      options: pollToFirebase({ ...poll, options }).options,
    });
  };
}

/**
 * Every poll on the trip, tallied, with `viewerUid`'s own votes. Ballots from
 * anyone no longer in the trip's `members` are left out, so a removed member's
 * votes stop counting.
 */
export async function getPollsWithTally(
  tripId: string,
  viewerUid: string,
): Promise<PollWithTally[]> {
  const db = getAdminFirestore();
  const [membersSnapshot, pollsSnapshot] = await Promise.all([
    db.collection("trips").doc(tripId).collection("members").get(),
    pollsCollection(db, tripId).get(),
  ]);
  const memberUids = new Set(membersSnapshot.docs.map((doc) => doc.id));
  return Promise.all(
    pollsSnapshot.docs.map(async (pollDoc) => {
      const poll = firebaseToPoll(pollDoc.id, tripId, pollDoc.data());
      const ballotsSnapshot = await pollDoc.ref.collection("ballots").get();
      const ballots = ballotsSnapshot.docs
        .filter((ballotDoc) => memberUids.has(ballotDoc.id))
        .map((ballotDoc) =>
          firebaseToYesMaybeNoBallot(ballotDoc.id, ballotDoc.data()),
        );
      return {
        ...poll,
        tally: tallyYesMaybeNo(poll.options, ballots),
        viewerVotes:
          ballots.find((ballot) => ballot.uid === viewerUid)?.votes ?? {},
      };
    }),
  );
}

/**
 * Casts or changes `uid`'s votes on some options of a poll, leaving their other
 * votes as they were. Rejects options that are not on the poll and closed polls.
 */
export async function castVotes(
  uid: string,
  tripId: string,
  pollId: string,
  votes: Record<string, InterestVote>,
): Promise<void> {
  const db = getAdminFirestore();
  const pollRef = pollsCollection(db, tripId).doc(pollId);
  await db.runTransaction(async (transaction) => {
    const pollSnap = await transaction.get(pollRef);
    if (!pollSnap.exists) throw new NotFoundError(`Poll ${pollId} not found`);
    const poll = firebaseToPoll(pollId, tripId, pollSnap.data() ?? {});
    if (poll.status === PollStatus.Closed) throw new PollClosedError(pollId);
    const optionIds = new Set(poll.options.map((option) => option.optionId));
    const unknown = Object.keys(votes).find((id) => !optionIds.has(id));
    if (unknown !== undefined) throw new UnknownPollOptionError(unknown);
    transaction.set(
      pollRef.collection("ballots").doc(uid),
      {
        ...yesMaybeNoBallotToFirebase({ uid, votes }),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  });
}
