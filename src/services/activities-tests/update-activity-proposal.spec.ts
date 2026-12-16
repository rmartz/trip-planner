import { beforeEach, describe, expect, it, vi } from "vitest";
import { FieldValue } from "firebase-admin/firestore";
import {
  type ActivityProposalInput,
  TimeOfDaySlot,
  TimeOfDaySlotType,
  TransportationMode,
} from "@/lib/types/activity";
import { PollBallotType, PollStatus } from "@/lib/types/poll";
import { TripRole } from "@/lib/types/trip";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import {
  ActivityEditForbiddenError,
  updateActivityProposal,
} from "../activities";
import { NotFoundError } from "../errors";
import { makeFakeFirestore, writeTo } from "../__fixtures__/fake-firestore";

const ACTIVITY_PATH = "trips/trip-3/stops/stop-8/activities/act-5";
const POLL_PATH = "trips/trip-3/polls/activities-stop-8";

const storedActivity = {
  tripId: "trip-3",
  name: "Old name",
  description: "Old description",
  estimatedDurationMinutes: 45,
  costPerPerson: 12,
  pinned: true,
  pinnedSlot: TimeOfDaySlot.Morning,
  proposedBy: "uid-proposer",
};

const storedPoll = {
  title: "Activities",
  ballotType: PollBallotType.YesMaybeNo,
  status: PollStatus.Open,
  options: [
    {
      optionId: "act-5",
      label: "Old name",
      subject: { type: "activity", id: "act-5" },
    },
    { optionId: "act-6", label: "Neighbor" },
  ],
  createdBy: "uid-proposer",
  createdAt: { toDate: () => new Date("2027-01-01T00:00:00Z") },
};

function makeProposalInput(
  overrides: Partial<ActivityProposalInput> = {},
): ActivityProposalInput {
  return {
    name: "New name",
    description: "New description",
    estimatedDurationMinutes: 95,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.MustOccurIn,
      slots: [TimeOfDaySlot.Evening],
    },
    groupSize: { min: 4 },
    costPerPerson: 30,
    transportationRequired: TransportationMode.Private,
    ...overrides,
  };
}

function stubStore(store: Record<string, Record<string, unknown>>) {
  const fake = makeFakeFirestore(store);
  vi.mocked(getAdminFirestore).mockReturnValue(fake.db);
  return fake;
}

function update(uid: string, role: TripRole, input = makeProposalInput()) {
  return updateActivityProposal(uid, role, "trip-3", "stop-8", "act-5", input);
}

describe("updateActivityProposal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("leaves every ballot alone when a Planner edits someone else's proposal", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: storedActivity,
      [POLL_PATH]: storedPoll,
    });

    await update("uid-planner", TripRole.Planner);

    const ballotWrites = [
      ...fake.transaction.set.mock.calls,
      ...fake.transaction.update.mock.calls,
    ].filter(([ref]) => ref.path.includes("/ballots/"));
    expect(ballotWrites).toEqual([]);
  });

  it("lets the proposer replace the proposal fields", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: storedActivity,
      [POLL_PATH]: storedPoll,
    });

    await update("uid-proposer", TripRole.Guest);

    expect(writeTo(fake.transaction.update, ACTIVITY_PATH)).toStrictEqual({
      tripId: "trip-3",
      ...makeProposalInput(),
    });
  });

  it("lets a Planner edit someone else's proposal", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: storedActivity,
      [POLL_PATH]: storedPoll,
    });

    await update("uid-planner", TripRole.Planner);

    expect(writeTo(fake.transaction.update, ACTIVITY_PATH)?.["name"]).toBe(
      "New name",
    );
  });

  it("forbids another Guest from editing", async () => {
    stubStore({ [ACTIVITY_PATH]: storedActivity, [POLL_PATH]: storedPoll });

    await expect(update("uid-other", TripRole.Guest)).rejects.toBeInstanceOf(
      ActivityEditForbiddenError,
    );
  });

  it("forbids a Guest from editing an activity with no proposer", async () => {
    stubStore({
      [ACTIVITY_PATH]: { ...storedActivity, proposedBy: undefined },
      [POLL_PATH]: storedPoll,
    });

    await expect(update("uid-other", TripRole.Guest)).rejects.toBeInstanceOf(
      ActivityEditForbiddenError,
    );
  });

  it("writes nothing when the edit is forbidden", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: storedActivity,
      [POLL_PATH]: storedPoll,
    });

    await expect(update("uid-other", TripRole.Guest)).rejects.toThrow();
    expect(fake.transaction.update).not.toHaveBeenCalled();
  });

  it("rejects a missing activity with NotFoundError", async () => {
    stubStore({ [POLL_PATH]: storedPoll });

    await expect(
      update("uid-planner", TripRole.Planner),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("deletes optional fields the edit leaves out", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: storedActivity,
      [POLL_PATH]: storedPoll,
    });

    await update("uid-proposer", TripRole.Guest, {
      name: "Bare",
      estimatedDurationMinutes: 20,
    });

    expect(writeTo(fake.transaction.update, ACTIVITY_PATH)).toStrictEqual({
      costPerPerson: FieldValue.delete(),
      description: FieldValue.delete(),
      groupSize: FieldValue.delete(),
      timeOfDaySlot: FieldValue.delete(),
      transportationRequired: FieldValue.delete(),
      tripId: "trip-3",
      name: "Bare",
      estimatedDurationMinutes: 20,
    });
  });

  it("leaves pinning and the proposer untouched", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: storedActivity,
      [POLL_PATH]: storedPoll,
    });

    await update("uid-planner", TripRole.Planner);

    const written = Object.keys(
      writeTo(fake.transaction.update, ACTIVITY_PATH) ?? {},
    );
    expect(
      written.filter((key) =>
        ["pinned", "pinnedSlot", "proposedBy"].includes(key),
      ),
    ).toEqual([]);
  });

  it("relabels the activity's poll option", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: storedActivity,
      [POLL_PATH]: storedPoll,
    });

    await update("uid-proposer", TripRole.Guest);

    expect(writeTo(fake.transaction.update, POLL_PATH)).toEqual({
      options: [
        {
          optionId: "act-5",
          label: "New name",
          subject: { type: "activity", id: "act-5" },
        },
        { optionId: "act-6", label: "Neighbor" },
      ],
    });
  });

  it("adds the option when the poll does not have it yet", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: storedActivity,
      [POLL_PATH]: { ...storedPoll, options: [storedPoll.options[1]] },
    });

    await update("uid-proposer", TripRole.Guest);

    expect(writeTo(fake.transaction.update, POLL_PATH)).toEqual({
      options: [
        { optionId: "act-6", label: "Neighbor" },
        {
          optionId: "act-5",
          label: "New name",
          subject: { type: "activity", id: "act-5" },
        },
      ],
    });
  });

  it("creates the stop's poll when there is none", async () => {
    const fake = stubStore({ [ACTIVITY_PATH]: storedActivity });

    await update("uid-proposer", TripRole.Guest);

    expect(writeTo(fake.transaction.set, POLL_PATH)).toMatchObject({
      options: [
        {
          optionId: "act-5",
          label: "New name",
          subject: { type: "activity", id: "act-5" },
        },
      ],
    });
  });

  it("finishes every read before its first write", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: storedActivity,
      [POLL_PATH]: storedPoll,
    });

    await update("uid-proposer", TripRole.Guest);

    expect(
      Math.max(...fake.transaction.get.mock.invocationCallOrder),
    ).toBeLessThan(
      Math.min(...fake.transaction.update.mock.invocationCallOrder),
    );
  });
});
