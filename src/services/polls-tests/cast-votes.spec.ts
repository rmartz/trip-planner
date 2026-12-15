import { beforeEach, describe, expect, it, vi } from "vitest";
import { FieldValue } from "firebase-admin/firestore";
import { InterestVote } from "@/lib/types/interest-vote";
import { PollBallotType, PollStatus } from "@/lib/types/poll";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { NotFoundError } from "../errors";
import { castVotes, PollClosedError, UnknownPollOptionError } from "../polls";
import {
  type FakeFirestore,
  makeFakeFirestore,
} from "../__fixtures__/fake-firestore";

const POLL_PATH = "trips/trip-2/polls/poll-6";
const BALLOT_PATH = `${POLL_PATH}/ballots/uid-voter`;

function makeStoredPoll(status: PollStatus) {
  return {
    title: "Activities",
    ballotType: PollBallotType.YesMaybeNo,
    status,
    options: [
      { optionId: "opt-1", label: "Zoo" },
      { optionId: "opt-2", label: "Aquarium" },
    ],
    createdBy: "uid-creator",
    createdAt: { toDate: () => new Date("2027-01-01T00:00:00Z") },
  };
}

function stubStore(store: Record<string, Record<string, unknown>>) {
  const fake = makeFakeFirestore(store);
  vi.mocked(getAdminFirestore).mockReturnValue(fake.db);
  return fake;
}

function ballotWrite(fake: FakeFirestore) {
  return fake.transaction.set.mock.calls.find(
    ([ref]) => ref.path === BALLOT_PATH,
  );
}

describe("castVotes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("writes the votes to the voter's ballot", async () => {
    const fake = stubStore({ [POLL_PATH]: makeStoredPoll(PollStatus.Open) });

    await castVotes("uid-voter", "trip-2", "poll-6", {
      "opt-2": InterestVote.Maybe,
    });

    expect(ballotWrite(fake)?.[1]).toStrictEqual({
      votes: { "opt-2": InterestVote.Maybe },
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  it("merges into the existing ballot so other votes are kept", async () => {
    const fake = stubStore({ [POLL_PATH]: makeStoredPoll(PollStatus.Open) });

    await castVotes("uid-voter", "trip-2", "poll-6", {
      "opt-1": InterestVote.Yes,
    });

    expect(ballotWrite(fake)?.[2]).toEqual({ merge: true });
  });

  it("runs inside a transaction", async () => {
    const fake = stubStore({ [POLL_PATH]: makeStoredPoll(PollStatus.Open) });

    await castVotes("uid-voter", "trip-2", "poll-6", {
      "opt-1": InterestVote.Yes,
    });

    expect(fake.runTransaction).toHaveBeenCalledTimes(1);
  });

  it("rejects a missing poll with NotFoundError", async () => {
    stubStore({});

    await expect(
      castVotes("uid-voter", "trip-2", "poll-6", { "opt-1": InterestVote.No }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects a closed poll with PollClosedError", async () => {
    stubStore({ [POLL_PATH]: makeStoredPoll(PollStatus.Closed) });

    await expect(
      castVotes("uid-voter", "trip-2", "poll-6", { "opt-1": InterestVote.No }),
    ).rejects.toBeInstanceOf(PollClosedError);
  });

  it("rejects an option that is not on the poll", async () => {
    stubStore({ [POLL_PATH]: makeStoredPoll(PollStatus.Open) });

    await expect(
      castVotes("uid-voter", "trip-2", "poll-6", {
        "opt-1": InterestVote.Yes,
        "opt-ghost": InterestVote.Yes,
      }),
    ).rejects.toThrow(new UnknownPollOptionError("opt-ghost"));
  });

  it("writes nothing when an option is unknown", async () => {
    const fake = stubStore({ [POLL_PATH]: makeStoredPoll(PollStatus.Open) });

    await expect(
      castVotes("uid-voter", "trip-2", "poll-6", {
        "opt-ghost": InterestVote.Yes,
      }),
    ).rejects.toBeInstanceOf(UnknownPollOptionError);
    expect(fake.transaction.set).not.toHaveBeenCalled();
  });
});
