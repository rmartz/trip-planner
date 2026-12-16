import { describe, expect, it, vi } from "vitest";
import { TransportationStatus } from "@/lib/types/transportation";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError, PlannerOnlyError } from "../errors";
import { makeTransportFakeDb } from "./transport-fake-db";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { getTransportForMember, getTransportOverview } from "../transportation";

const DRIVER = {
  direction: "there",
  offeredToUids: ["uid-rider"],
  routeName: "I-90",
  seatCount: 3,
  status: TransportationStatus.DrivingWithSeats,
  uid: "uid-driver",
};

function useFakeDb(transportation: Record<string, Record<string, unknown>>) {
  const fake = makeTransportFakeDb({
    members: {
      "uid-driver": { role: TripRole.Guest },
      "uid-other": { role: TripRole.Guest },
      "uid-planner": { role: TripRole.Planner },
      "uid-rider": { role: TripRole.Guest },
    },
    nonAccountMembers: ["na-riley"],
    transportation,
  });
  vi.mocked(getAdminFirestore).mockReturnValue(
    fake.db as unknown as ReturnType<typeof getAdminFirestore>,
  );
  return fake;
}

const NEEDS_RIDE = {
  direction: "there",
  status: TransportationStatus.NeedTransportation,
  uid: "uid-rider",
};

describe("getTransportForMember", () => {
  it("returns the member's own entries and the drivers offering them a seat", async () => {
    useFakeDb({ "uid-driver_there": DRIVER, "uid-rider_there": NEEDS_RIDE });
    const { entries } = await getTransportForMember("uid-rider", "trip-1");
    expect(entries.map((entry) => entry.entryId)).toEqual([
      "uid-rider_there",
      "uid-driver_there",
    ]);
  });

  it("hides whom else the driver offered seats to", async () => {
    useFakeDb({
      "uid-driver_there": {
        ...DRIVER,
        offeredToUids: ["uid-rider", "uid-other"],
      },
      "uid-rider_there": NEEDS_RIDE,
    });
    const { entries } = await getTransportForMember("uid-rider", "trip-1");
    const driver = entries.find((entry) => entry.uid === "uid-driver");
    expect(driver?.offeredToUids).toEqual(["uid-rider"]);
  });

  it("hides drivers who did not offer the member a seat", async () => {
    useFakeDb({ "uid-driver_there": DRIVER });
    const { entries } = await getTransportForMember("uid-other", "trip-1");
    expect(entries).toEqual([]);
  });

  it("hides offers once the member no longer needs a ride", async () => {
    useFakeDb({
      "uid-driver_there": DRIVER,
      "uid-rider_there": {
        ...NEEDS_RIDE,
        status: TransportationStatus.FlyingOrOther,
      },
    });
    const { entries } = await getTransportForMember("uid-rider", "trip-1");
    expect(entries.map((entry) => entry.uid)).toEqual(["uid-rider"]);
  });

  it("reports each visible driver's free seats", async () => {
    useFakeDb({
      "uid-driver_there": DRIVER,
      "uid-other_there": {
        direction: "there",
        ridingWithUid: "uid-driver",
        status: TransportationStatus.RidingWith,
        uid: "uid-other",
      },
      "uid-rider_there": NEEDS_RIDE,
    });
    const { seatsLeftByEntryId } = await getTransportForMember(
      "uid-rider",
      "trip-1",
    );
    expect(seatsLeftByEntryId).toEqual({ "uid-driver_there": 2 });
  });

  it("gives a driver their own spare seats, net of their riders", async () => {
    useFakeDb({
      "uid-driver_there": DRIVER,
      "uid-other_there": {
        direction: "there",
        ridingWithUid: "uid-driver",
        status: TransportationStatus.RidingWith,
        uid: "uid-other",
      },
    });
    const { seatsLeftByEntryId } = await getTransportForMember(
      "uid-driver",
      "trip-1",
    );
    expect(seatsLeftByEntryId).toEqual({ "uid-driver_there": 2 });
  });

  it("rejects someone who isn't on the trip", async () => {
    useFakeDb({});
    await expect(
      getTransportForMember("uid-stranger", "trip-1"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("getTransportOverview", () => {
  it("summarises both directions over account and non-account members", async () => {
    useFakeDb({ "uid-driver_there": DRIVER });
    const overview = await getTransportOverview("uid-planner", "trip-1");
    expect(
      overview.directions.map((summary) => [
        summary.direction,
        summary.demand.noReply,
      ]),
    ).toEqual([
      ["there", 4],
      ["home", 5],
    ]);
  });

  it("lists non-account members for the sorted-own toggles", async () => {
    useFakeDb({});
    const overview = await getTransportOverview("uid-planner", "trip-1");
    expect(overview.nonAccountMemberIds).toEqual(["na-riley"]);
  });

  it("is Planner-only", async () => {
    useFakeDb({});
    await expect(
      getTransportOverview("uid-rider", "trip-1"),
    ).rejects.toBeInstanceOf(PlannerOnlyError);
  });
});
