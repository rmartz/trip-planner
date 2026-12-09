import { describe, expect, it } from "vitest";
import { FieldValue } from "firebase-admin/firestore";
import { PollBallotType, PollStatus } from "@/lib/types/poll";
import type { PollOption } from "@/lib/types/poll";
import {
  activityPollId,
  addActivityPollOption,
  prepareActivityPollRelabel,
} from "../polls";
import { makeFakeFirestore, writeTo } from "./fake-firestore";

const POLL_PATH = "trips/trip-7/polls/activities-stop-3";

function makePollOption(id: string, label: string): PollOption {
  return { optionId: id, label, subject: { type: "activity", id } };
}

function makeStoredPoll(options: PollOption[]) {
  return {
    title: "Activities",
    ballotType: PollBallotType.YesMaybeNo,
    status: PollStatus.Open,
    options,
    createdBy: "uid-first-proposer",
    createdAt: { toDate: () => new Date("2027-01-05T00:00:00Z") },
  };
}

describe("activityPollId", () => {
  it("derives the poll id from the stop id", () => {
    expect(activityPollId("stop-42")).toBe("activities-stop-42");
  });
});

describe("addActivityPollOption", () => {
  const newOption = makePollOption("act-new", "Whale watching");

  it("creates the stop's poll with the option when it does not exist", async () => {
    const fake = makeFakeFirestore({});

    await addActivityPollOption(fake.db, fake.tx, {
      tripId: "trip-7",
      stopId: "stop-3",
      uid: "uid-proposer",
      option: newOption,
    });

    expect(writeTo(fake.transaction.set, POLL_PATH)).toStrictEqual({
      title: "Activities",
      ballotType: PollBallotType.YesMaybeNo,
      status: PollStatus.Open,
      options: [newOption],
      createdBy: "uid-proposer",
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  it("does not update anything when it creates the poll", async () => {
    const fake = makeFakeFirestore({});

    await addActivityPollOption(fake.db, fake.tx, {
      tripId: "trip-7",
      stopId: "stop-3",
      uid: "uid-proposer",
      option: newOption,
    });

    expect(fake.transaction.update).not.toHaveBeenCalled();
  });

  it("appends the option to an existing poll", async () => {
    const existing = makePollOption("act-old", "Ferry ride");
    const fake = makeFakeFirestore({
      [POLL_PATH]: makeStoredPoll([existing]),
    });

    await addActivityPollOption(fake.db, fake.tx, {
      tripId: "trip-7",
      stopId: "stop-3",
      uid: "uid-proposer",
      option: newOption,
    });

    expect(writeTo(fake.transaction.update, POLL_PATH)).toEqual({
      options: [existing, newOption],
    });
  });

  it("does not overwrite an existing poll", async () => {
    const fake = makeFakeFirestore({
      [POLL_PATH]: makeStoredPoll([makePollOption("act-old", "Ferry ride")]),
    });

    await addActivityPollOption(fake.db, fake.tx, {
      tripId: "trip-7",
      stopId: "stop-3",
      uid: "uid-proposer",
      option: newOption,
    });

    expect(fake.transaction.set).not.toHaveBeenCalled();
  });
});

describe("prepareActivityPollRelabel", () => {
  it("reads the poll before returning the writer", async () => {
    const fake = makeFakeFirestore({});

    await prepareActivityPollRelabel(fake.db, fake.tx, {
      tripId: "trip-7",
      stopId: "stop-3",
    });

    expect(fake.transaction.get.mock.calls.map(([ref]) => ref.path)).toEqual([
      POLL_PATH,
    ]);
  });

  it("does not write until the writer is called", async () => {
    const fake = makeFakeFirestore({
      [POLL_PATH]: makeStoredPoll([makePollOption("act-1", "Old label")]),
    });

    await prepareActivityPollRelabel(fake.db, fake.tx, {
      tripId: "trip-7",
      stopId: "stop-3",
    });

    expect(fake.transaction.update).not.toHaveBeenCalled();
  });

  it("relabels only the matching option", async () => {
    const other = makePollOption("act-2", "Untouched");
    const fake = makeFakeFirestore({
      [POLL_PATH]: makeStoredPoll([
        makePollOption("act-1", "Old label"),
        other,
      ]),
    });

    const relabel = await prepareActivityPollRelabel(fake.db, fake.tx, {
      tripId: "trip-7",
      stopId: "stop-3",
    });
    relabel("act-1", "New label");

    expect(writeTo(fake.transaction.update, POLL_PATH)).toEqual({
      options: [makePollOption("act-1", "New label"), other],
    });
  });

  it("writes nothing when the stop has no poll", async () => {
    const fake = makeFakeFirestore({});

    const relabel = await prepareActivityPollRelabel(fake.db, fake.tx, {
      tripId: "trip-7",
      stopId: "stop-3",
    });
    relabel("act-1", "New label");

    expect(fake.transaction.update).not.toHaveBeenCalled();
  });
});
