import { describe, expect, it } from "vitest";
import { InterestVote } from "@/lib/types/interest-vote";
import { PollBallotType, PollStatus } from "@/lib/types/poll";
import type { Poll } from "@/lib/types/poll";
import {
  firebaseToPoll,
  firebaseToYesMaybeNoBallot,
  pollToFirebase,
  yesMaybeNoBallotToFirebase,
} from "./poll";

const CREATED_AT = new Date("2027-02-14T09:30:00Z");

function makeTimestamp(date: Date) {
  return { toDate: () => date };
}

function makePoll(
  overrides: Partial<Omit<Poll, "pollId" | "tripId" | "createdAt">> = {},
): Omit<Poll, "pollId" | "tripId" | "createdAt"> {
  return {
    title: "Dinner spots",
    ballotType: PollBallotType.YesMaybeNo,
    status: PollStatus.Closed,
    options: [
      {
        optionId: "opt-ramen",
        label: "Ramen bar",
        subject: { type: "activity", id: "act-ramen" },
      },
      { optionId: "opt-tacos", label: "Taco truck" },
    ],
    createdBy: "uid-creator",
    ...overrides,
  };
}

describe("firebaseToPoll", () => {
  it("maps a fully populated document", () => {
    const poll = firebaseToPoll("poll-9", "trip-4", {
      ...makePoll(),
      createdAt: makeTimestamp(CREATED_AT),
    });

    expect(poll).toEqual({
      pollId: "poll-9",
      tripId: "trip-4",
      ...makePoll(),
      createdAt: CREATED_AT,
    });
  });

  it("falls back to an open Yes/Maybe/No poll for an unknown status and ballot type", () => {
    const poll = firebaseToPoll("poll-9", "trip-4", {
      ...makePoll(),
      ballotType: "ranked-choice",
      status: "archived",
      createdAt: makeTimestamp(CREATED_AT),
    });

    expect([poll.ballotType, poll.status]).toEqual([
      PollBallotType.YesMaybeNo,
      PollStatus.Open,
    ]);
  });

  it("drops malformed options and keeps valid ones", () => {
    const poll = firebaseToPoll("poll-9", "trip-4", {
      ...makePoll(),
      options: [
        { optionId: "opt-good", label: "Good" },
        { optionId: "opt-no-label" },
        { optionId: "opt-bad-subject", label: "Bad", subject: { type: "x" } },
        "not-an-object",
      ],
      createdAt: makeTimestamp(CREATED_AT),
    });

    expect(poll.options).toEqual([{ optionId: "opt-good", label: "Good" }]);
  });

  it("treats non-array options as an empty list", () => {
    const poll = firebaseToPoll("poll-9", "trip-4", {
      ...makePoll(),
      options: { optionId: "opt-1", label: "One" },
      createdAt: makeTimestamp(CREATED_AT),
    });

    expect(poll.options).toEqual([]);
  });

  it("defaults missing title and createdBy to empty strings", () => {
    const poll = firebaseToPoll("poll-9", "trip-4", {
      createdAt: makeTimestamp(CREATED_AT),
    });

    expect([poll.title, poll.createdBy]).toEqual(["", ""]);
  });
});

describe("pollToFirebase", () => {
  it("writes the stored poll fields", () => {
    expect(pollToFirebase(makePoll())).toEqual(makePoll());
  });

  it("omits subject on options that have none", () => {
    const data = pollToFirebase(
      makePoll({ options: [{ optionId: "opt-1", label: "One" }] }),
    );

    expect(Object.keys(data.options[0] ?? {})).toEqual(["optionId", "label"]);
  });

  it("round-trips through firebaseToPoll", () => {
    const poll = firebaseToPoll("poll-2", "trip-8", {
      ...pollToFirebase(makePoll()),
      createdAt: makeTimestamp(CREATED_AT),
    });

    expect(poll).toEqual({
      pollId: "poll-2",
      tripId: "trip-8",
      ...makePoll(),
      createdAt: CREATED_AT,
    });
  });
});

describe("firebaseToYesMaybeNoBallot", () => {
  it("maps the uid and valid votes", () => {
    const ballot = firebaseToYesMaybeNoBallot("uid-voter", {
      votes: { "opt-1": "yes", "opt-2": "maybe", "opt-3": "no" },
    });

    expect(ballot).toEqual({
      uid: "uid-voter",
      votes: {
        "opt-1": InterestVote.Yes,
        "opt-2": InterestVote.Maybe,
        "opt-3": InterestVote.No,
      },
    });
  });

  it("drops votes with unknown values", () => {
    const ballot = firebaseToYesMaybeNoBallot("uid-voter", {
      votes: { "opt-1": "definitely", "opt-2": 3, "opt-3": "maybe" },
    });

    expect(ballot.votes).toEqual({ "opt-3": InterestVote.Maybe });
  });

  it("returns no votes when the votes field is missing", () => {
    expect(firebaseToYesMaybeNoBallot("uid-voter", {}).votes).toEqual({});
  });

  it("returns no votes when the votes field is null", () => {
    expect(
      firebaseToYesMaybeNoBallot("uid-voter", { votes: null }).votes,
    ).toEqual({});
  });
});

describe("yesMaybeNoBallotToFirebase", () => {
  it("stores only the votes", () => {
    const data = yesMaybeNoBallotToFirebase({
      uid: "uid-voter",
      votes: { "opt-1": InterestVote.No },
    });

    expect(data).toEqual({ votes: { "opt-1": InterestVote.No } });
  });

  it("copies the votes rather than sharing the object", () => {
    const votes = { "opt-1": InterestVote.Yes };

    const data = yesMaybeNoBallotToFirebase({ uid: "uid-voter", votes });

    expect(data.votes).not.toBe(votes);
  });
});
