import { describe, expect, it } from "vitest";
import { FieldValue } from "firebase-admin/firestore";
import { PollBallotType, PollStatus } from "@/lib/types/poll";
import type { PollOption } from "@/lib/types/poll";
import { prepareActivityPollOptionUpsert } from "../polls";
import { makeFakeFirestore, writeTo } from "../__fixtures__/fake-firestore";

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

const ARGS = { tripId: "trip-7", stopId: "stop-3", uid: "uid-proposer" };

describe("prepareActivityPollOptionUpsert", () => {
  const newOption = makePollOption("act-new", "Whale watching");

  it("reads the poll before returning the writer", async () => {
    const fake = makeFakeFirestore({});

    await prepareActivityPollOptionUpsert(fake.db, fake.tx, ARGS);

    expect(fake.transaction.get.mock.calls.map(([ref]) => ref.path)).toEqual([
      POLL_PATH,
    ]);
  });

  it("does not write until the writer is called", async () => {
    const fake = makeFakeFirestore({
      [POLL_PATH]: makeStoredPoll([makePollOption("act-1", "Old label")]),
    });

    await prepareActivityPollOptionUpsert(fake.db, fake.tx, ARGS);

    expect(fake.transaction.update).not.toHaveBeenCalled();
  });

  it("creates the stop's poll with the option when it does not exist", async () => {
    const fake = makeFakeFirestore({});

    const upsert = await prepareActivityPollOptionUpsert(
      fake.db,
      fake.tx,
      ARGS,
    );
    upsert(newOption);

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

    const upsert = await prepareActivityPollOptionUpsert(
      fake.db,
      fake.tx,
      ARGS,
    );
    upsert(newOption);

    expect(fake.transaction.update).not.toHaveBeenCalled();
  });

  it("appends a missing option to an existing poll", async () => {
    const existing = makePollOption("act-old", "Ferry ride");
    const fake = makeFakeFirestore({
      [POLL_PATH]: makeStoredPoll([existing]),
    });

    const upsert = await prepareActivityPollOptionUpsert(
      fake.db,
      fake.tx,
      ARGS,
    );
    upsert(newOption);

    expect(writeTo(fake.transaction.update, POLL_PATH)).toEqual({
      options: [existing, newOption],
    });
  });

  it("does not overwrite an existing poll", async () => {
    const fake = makeFakeFirestore({
      [POLL_PATH]: makeStoredPoll([makePollOption("act-old", "Ferry ride")]),
    });

    const upsert = await prepareActivityPollOptionUpsert(
      fake.db,
      fake.tx,
      ARGS,
    );
    upsert(newOption);

    expect(fake.transaction.set).not.toHaveBeenCalled();
  });

  it("relabels only the matching option when it is already on the poll", async () => {
    const other = makePollOption("act-2", "Untouched");
    const fake = makeFakeFirestore({
      [POLL_PATH]: makeStoredPoll([
        makePollOption("act-1", "Old label"),
        other,
      ]),
    });

    const upsert = await prepareActivityPollOptionUpsert(
      fake.db,
      fake.tx,
      ARGS,
    );
    upsert(makePollOption("act-1", "New label"));

    expect(writeTo(fake.transaction.update, POLL_PATH)).toEqual({
      options: [makePollOption("act-1", "New label"), other],
    });
  });
});
