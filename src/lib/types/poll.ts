import type { InterestVote } from "./interest-vote";

/**
 * How members vote on a poll. Only Yes/Maybe/No is implemented today; Approval
 * and Ranked ballots (#627) add members here, each with its own ballot shape
 * and tally function in `src/lib/polls/`.
 */
export enum PollBallotType {
  YesMaybeNo = "yes-maybe-no",
}

export enum PollStatus {
  Closed = "closed",
  Open = "open",
}

/** What a poll option stands for, so feature code can join it to its entity. */
export type PollSubjectType = "activity";

export interface PollSubject {
  type: PollSubjectType;
  id: string;
}

export interface PollOption {
  optionId: string;
  label: string;
  subject?: PollSubject;
}

/** A trip-scoped poll, stored at `trips/{tripId}/polls/{pollId}`. */
export interface Poll {
  pollId: string;
  tripId: string;
  title: string;
  ballotType: PollBallotType;
  status: PollStatus;
  options: PollOption[];
  createdBy: string;
  createdAt: Date;
}

/**
 * One member's Yes/Maybe/No ballot, stored at
 * `trips/{tripId}/polls/{pollId}/ballots/{uid}`: option id → vote. Options the
 * member has not voted on are absent.
 */
export interface YesMaybeNoBallot {
  uid: string;
  votes: Record<string, InterestVote>;
}

export interface YesMaybeNoCounts {
  yes: number;
  maybe: number;
  no: number;
}

export interface YesMaybeNoVoters {
  yes: string[];
  maybe: string[];
  no: string[];
}

export interface YesMaybeNoOptionTally {
  optionId: string;
  counts: YesMaybeNoCounts;
  /** Voter uids per answer, sorted, so votes are visible by name. */
  voters: YesMaybeNoVoters;
  /** Yes = 2, Maybe = 1, No = 0. */
  score: number;
}

/** A poll with its tally and the requesting member's own ballot. */
export interface PollWithTally extends Poll {
  tally: YesMaybeNoOptionTally[];
  viewerVotes: Record<string, InterestVote>;
}
