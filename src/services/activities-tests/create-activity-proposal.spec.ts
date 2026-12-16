import { beforeEach, describe, expect, it, vi } from "vitest";
import { FieldValue } from "firebase-admin/firestore";
import {
  type ActivityProposalInput,
  TimeOfDaySlot,
  TimeOfDaySlotType,
  TransportationMode,
} from "@/lib/types/activity";
import { InterestVote } from "@/lib/types/interest-vote";
import { PollBallotType, PollStatus } from "@/lib/types/poll";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { createActivityProposal } from "../activities";
import { NotFoundError } from "../errors";
import { makeFakeFirestore, writeTo } from "../__fixtures__/fake-firestore";

const STOP_PATH = "trips/trip-1/stops/stop-1";
const NEW_ID = "act-auto-9";
const ACTIVITY_PATH = `${STOP_PATH}/activities/${NEW_ID}`;
const POLL_PATH = "trips/trip-1/polls/activities-stop-1";
const BALLOT_PATH = `${POLL_PATH}/ballots/uid-proposer`;

function makeProposalInput(
  overrides: Partial<ActivityProposalInput> = {},
): ActivityProposalInput {
  return {
    name: "Underground tour",
    description: "Historic tunnels",
    estimatedDurationMinutes: 85,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.PreferredIn,
      slots: [TimeOfDaySlot.Afternoon],
    },
    groupSize: { min: 2, max: 10 },
    costPerPerson: 28,
    transportationRequired: TransportationMode.Walking,
    ...overrides,
  };
}

function stubStore(store: Record<string, Record<string, unknown>>) {
  const fake = makeFakeFirestore(store, NEW_ID);
  vi.mocked(getAdminFirestore).mockReturnValue(fake.db);
  return fake;
}

const existingPoll = {
  title: "Activities",
  ballotType: PollBallotType.YesMaybeNo,
  status: PollStatus.Open,
  options: [{ optionId: "act-old", label: "Old one" }],
  createdBy: "uid-first",
  createdAt: { toDate: () => new Date("2027-01-01T00:00:00Z") },
};

describe("createActivityProposal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the new activity id", async () => {
    stubStore({ [STOP_PATH]: { name: "Seattle" } });

    const id = await createActivityProposal(
      "uid-proposer",
      "trip-1",
      "stop-1",
      makeProposalInput(),
    );

    expect(id).toBe(NEW_ID);
  });

  it("writes the activity with its proposer, trip and server timestamp", async () => {
    const fake = stubStore({ [STOP_PATH]: { name: "Seattle" } });

    await createActivityProposal(
      "uid-proposer",
      "trip-1",
      "stop-1",
      makeProposalInput(),
    );

    expect(writeTo(fake.transaction.set, ACTIVITY_PATH)).toStrictEqual({
      tripId: "trip-1",
      ...makeProposalInput(),
      proposedBy: "uid-proposer",
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  it("creates the stop's poll with the activity as its option when absent", async () => {
    const fake = stubStore({ [STOP_PATH]: { name: "Seattle" } });

    await createActivityProposal(
      "uid-proposer",
      "trip-1",
      "stop-1",
      makeProposalInput({ name: "Seaplane flight" }),
    );

    expect(writeTo(fake.transaction.set, POLL_PATH)?.["options"]).toEqual([
      {
        optionId: NEW_ID,
        label: "Seaplane flight",
        subject: { type: "activity", id: NEW_ID },
      },
    ]);
  });

  it("appends the activity to the stop's existing poll", async () => {
    const fake = stubStore({
      [STOP_PATH]: { name: "Seattle" },
      [POLL_PATH]: existingPoll,
    });

    await createActivityProposal(
      "uid-proposer",
      "trip-1",
      "stop-1",
      makeProposalInput({ name: "Seaplane flight" }),
    );

    expect(writeTo(fake.transaction.update, POLL_PATH)).toEqual({
      options: [
        { optionId: "act-old", label: "Old one" },
        {
          optionId: NEW_ID,
          label: "Seaplane flight",
          subject: { type: "activity", id: NEW_ID },
        },
      ],
    });
  });

  it("records the proposer's Yes vote on the new activity", async () => {
    const fake = stubStore({ [STOP_PATH]: { name: "Seattle" } });

    await createActivityProposal(
      "uid-proposer",
      "trip-1",
      "stop-1",
      makeProposalInput(),
    );

    expect(writeTo(fake.transaction.set, BALLOT_PATH)).toStrictEqual({
      votes: { [NEW_ID]: InterestVote.Yes },
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  it("merges the vote so the proposer's other votes are kept", async () => {
    const fake = stubStore({ [STOP_PATH]: { name: "Seattle" } });

    await createActivityProposal(
      "uid-proposer",
      "trip-1",
      "stop-1",
      makeProposalInput(),
    );

    const ballotWrite = fake.transaction.set.mock.calls.find(
      ([ref]) => ref.path === BALLOT_PATH,
    );
    expect(ballotWrite?.[2]).toEqual({ merge: true });
  });

  it("finishes every read before its first write", async () => {
    const fake = stubStore({
      [STOP_PATH]: { name: "Seattle" },
      [POLL_PATH]: existingPoll,
    });

    await createActivityProposal(
      "uid-proposer",
      "trip-1",
      "stop-1",
      makeProposalInput(),
    );

    const lastRead = Math.max(...fake.transaction.get.mock.invocationCallOrder);
    const firstWrite = Math.min(
      ...fake.transaction.set.mock.invocationCallOrder,
      ...fake.transaction.update.mock.invocationCallOrder,
    );
    expect(lastRead).toBeLessThan(firstWrite);
  });

  it("rejects a missing stop with NotFoundError", async () => {
    stubStore({});

    await expect(
      createActivityProposal(
        "uid-proposer",
        "trip-1",
        "stop-1",
        makeProposalInput(),
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("writes nothing when the stop is missing", async () => {
    const fake = stubStore({});

    await expect(
      createActivityProposal(
        "uid-proposer",
        "trip-1",
        "stop-1",
        makeProposalInput(),
      ),
    ).rejects.toThrow();
    expect([
      fake.transaction.set.mock.calls.length,
      fake.transaction.update.mock.calls.length,
    ]).toEqual([0, 0]);
  });
});
