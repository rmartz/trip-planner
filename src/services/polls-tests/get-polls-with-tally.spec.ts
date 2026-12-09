import { beforeEach, describe, expect, it, vi } from "vitest";
import { InterestVote } from "@/lib/types/interest-vote";
import { PollBallotType, PollStatus } from "@/lib/types/poll";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { getPollsWithTally } from "../polls";
import { makeFakeFirestore } from "../__fixtures__/fake-firestore";

const POLLS_PATH = "trips/trip-5/polls";
const CREATED_AT = new Date("2027-04-02T18:00:00Z");

function makeStoredPoll(title: string, optionIds: string[]) {
  return {
    title,
    ballotType: PollBallotType.YesMaybeNo,
    status: PollStatus.Open,
    options: optionIds.map((optionId) => ({
      optionId,
      label: `Label ${optionId}`,
    })),
    createdBy: "uid-creator",
    createdAt: { toDate: () => CREATED_AT },
  };
}

/** Current trip members; a ballot from anyone else is not counted. */
const MEMBER_DOCS = Object.fromEntries(
  ["uid-a", "uid-b", "uid-other", "uid-viewer"].map((uid) => [
    `trips/trip-5/members/${uid}`,
    { uid },
  ]),
);

function stubStore(store: Record<string, Record<string, unknown>>) {
  vi.mocked(getAdminFirestore).mockReturnValue(
    makeFakeFirestore({ ...MEMBER_DOCS, ...store }).db,
  );
}

describe("getPollsWithTally", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns an empty list when the trip has no polls", async () => {
    stubStore({});

    expect(await getPollsWithTally("trip-5", "uid-viewer")).toEqual([]);
  });

  it("maps each poll with its id and trip", async () => {
    stubStore({
      [`${POLLS_PATH}/poll-a`]: makeStoredPoll("Dinner", ["opt-1"]),
      [`${POLLS_PATH}/poll-b`]: makeStoredPoll("Hikes", ["opt-2"]),
    });

    const polls = await getPollsWithTally("trip-5", "uid-viewer");

    expect(
      polls.map(({ pollId, title, tripId }) => ({ pollId, title, tripId })),
    ).toEqual([
      { pollId: "poll-a", title: "Dinner", tripId: "trip-5" },
      { pollId: "poll-b", title: "Hikes", tripId: "trip-5" },
    ]);
  });

  it("tallies the poll's ballots", async () => {
    stubStore({
      [`${POLLS_PATH}/poll-a`]: makeStoredPoll("Dinner", ["opt-1"]),
      [`${POLLS_PATH}/poll-a/ballots/uid-b`]: { votes: { "opt-1": "maybe" } },
      [`${POLLS_PATH}/poll-a/ballots/uid-a`]: { votes: { "opt-1": "yes" } },
    });

    const [poll] = await getPollsWithTally("trip-5", "uid-viewer");

    expect(poll?.tally).toEqual([
      {
        optionId: "opt-1",
        counts: { yes: 1, maybe: 1, no: 0 },
        voters: { yes: ["uid-a"], maybe: ["uid-b"], no: [] },
        score: 3,
      },
    ]);
  });

  it("does not count another poll's ballots", async () => {
    stubStore({
      [`${POLLS_PATH}/poll-a`]: makeStoredPoll("Dinner", ["opt-1"]),
      [`${POLLS_PATH}/poll-b`]: makeStoredPoll("Hikes", ["opt-1"]),
      [`${POLLS_PATH}/poll-b/ballots/uid-a`]: { votes: { "opt-1": "yes" } },
    });

    const [pollA] = await getPollsWithTally("trip-5", "uid-viewer");

    expect(pollA?.tally[0]?.counts).toEqual({ yes: 0, maybe: 0, no: 0 });
  });

  it("returns the viewer's own votes", async () => {
    stubStore({
      [`${POLLS_PATH}/poll-a`]: makeStoredPoll("Dinner", ["opt-1", "opt-2"]),
      [`${POLLS_PATH}/poll-a/ballots/uid-other`]: {
        votes: { "opt-1": "yes" },
      },
      [`${POLLS_PATH}/poll-a/ballots/uid-viewer`]: {
        votes: { "opt-1": "no", "opt-2": "maybe" },
      },
    });

    const [poll] = await getPollsWithTally("trip-5", "uid-viewer");

    expect(poll?.viewerVotes).toEqual({
      "opt-1": InterestVote.No,
      "opt-2": InterestVote.Maybe,
    });
  });

  it("returns empty viewer votes when the viewer has not voted", async () => {
    stubStore({
      [`${POLLS_PATH}/poll-a`]: makeStoredPoll("Dinner", ["opt-1"]),
      [`${POLLS_PATH}/poll-a/ballots/uid-other`]: {
        votes: { "opt-1": "yes" },
      },
    });

    const [poll] = await getPollsWithTally("trip-5", "uid-viewer");

    expect(poll?.viewerVotes).toEqual({});
  });

  it("does not count a ballot from someone no longer a member", async () => {
    stubStore({
      [`${POLLS_PATH}/poll-a`]: makeStoredPoll("Dinner", ["opt-1"]),
      [`${POLLS_PATH}/poll-a/ballots/uid-a`]: { votes: { "opt-1": "yes" } },
      [`${POLLS_PATH}/poll-a/ballots/uid-removed`]: {
        votes: { "opt-1": "no" },
      },
    });

    const [poll] = await getPollsWithTally("trip-5", "uid-viewer");

    expect(poll?.tally[0]?.voters).toEqual({
      yes: ["uid-a"],
      maybe: [],
      no: [],
    });
  });
});
