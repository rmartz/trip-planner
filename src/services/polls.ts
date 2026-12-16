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
 * Reads a stop's activity poll for `transaction` and returns a writer that
 * upserts one option: it creates the poll on first use, appends the option if
 * it is missing, or relabels it. Split so the caller can finish its own reads
 * first, as transactions require reads before writes.
 */
export async function prepareActivityPollOptionUpsert(
  db: Firestore,
  transaction: Transaction,
  args: { tripId: string; stopId: string; uid: string },
): Promise<(option: PollOption) => void> {
  const pollRef = pollsCollection(db, args.tripId).doc(
    activityPollId(args.stopId),
  );
  const pollSnap = await transaction.get(pollRef);
  return (option) => {
    if (!pollSnap.exists) {
      transaction.set(pollRef, {
        ...pollToFirebase({
          title: ACTIVITY_POLL_TITLE,
          ballotType: PollBallotType.YesMaybeNo,
          status: PollStatus.Open,
          options: [option],
          createdBy: args.uid,
        }),
        createdAt: FieldValue.serverTimestamp(),
      });
      return;
    }
    const poll = firebaseToPoll(
      pollSnap.id,
      args.tripId,
      pollSnap.data() ?? {},
    );
    const exists = poll.options.some(
      ({ optionId }) => optionId === option.optionId,
    );
    const options = exists
      ? poll.options.map((existing) =>
          existing.optionId === option.optionId
            ? { ...existing, label: option.label }
            : existing,
        )
      : [...poll.options, option];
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
    mergeBallotVotes(db, transaction, { tripId, pollId, uid, votes });
  });
}

/**
 * Merges `votes` into `uid`'s ballot on a poll within `transaction`, leaving
 * their other votes as they were. Checks nothing: callers validate the poll and
 * its options first.
 */
export function mergeBallotVotes(
  db: Firestore,
  transaction: Transaction,
  args: {
    tripId: string;
    pollId: string;
    uid: string;
    votes: Record<string, InterestVote>;
  },
): void {
  transaction.set(
    pollsCollection(db, args.tripId)
      .doc(args.pollId)
      .collection("ballots")
      .doc(args.uid),
    {
      ...yesMaybeNoBallotToFirebase({ uid: args.uid, votes: args.votes }),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
}
