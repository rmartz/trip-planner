import { describe, expect, it } from "vitest";
import {
  type TransportationEntry,
  TransportationStatus,
} from "@/lib/types/transportation";
import { computeTransportSummary, countRiders } from "./transport";

function makeEntry(
  overrides: Partial<TransportationEntry> & { uid: string },
): TransportationEntry {
  return {
    direction: "there",
    entryId: `${overrides.uid}_${overrides.direction ?? "there"}`,
    routeName: "",
    status: TransportationStatus.NeedTransportation,
    ...overrides,
  };
}

const DRIVER = makeEntry({
  offeredToUids: ["uid-a", "uid-b"],
  routeName: "I-90",
  seatCount: 3,
  status: TransportationStatus.DrivingWithSeats,
  uid: "uid-d",
});

describe("countRiders", () => {
  it("counts members riding with the driver", () => {
    const entries = [
      makeEntry({
        ridingWithUid: "uid-d",
        status: TransportationStatus.RidingWith,
        uid: "uid-a",
      }),
      makeEntry({
        ridingWithUid: "uid-other",
        status: TransportationStatus.RidingWith,
        uid: "uid-b",
      }),
    ];
    expect(countRiders("uid-d", entries)).toBe(1);
  });
});

describe("computeTransportSummary — demand", () => {
  const entries = [
    DRIVER,
    makeEntry({ status: TransportationStatus.Driving, uid: "uid-e" }),
    makeEntry({ status: TransportationStatus.FlyingOrOther, uid: "uid-f" }),
    makeEntry({ uid: "uid-a" }),
    makeEntry({ uid: "uid-b" }),
  ];
  const memberIds = ["uid-d", "uid-e", "uid-f", "uid-a", "uid-b", "uid-silent"];

  it("counts both kinds of driver as driving", () => {
    expect(
      computeTransportSummary("there", memberIds, entries).demand.driving,
    ).toBe(2);
  });

  it("counts members making their own way as haveOwn", () => {
    expect(
      computeTransportSummary("there", memberIds, entries).demand.haveOwn,
    ).toBe(1);
  });

  it("counts members needing a ride", () => {
    expect(
      computeTransportSummary("there", memberIds, entries).demand.needRide,
    ).toBe(2);
  });

  it("counts members riding in another car as riding", () => {
    const rider = makeEntry({
      ridingWithUid: "uid-d",
      status: TransportationStatus.RidingWith,
      uid: "uid-r",
    });
    expect(
      computeTransportSummary(
        "there",
        [...memberIds, "uid-r"],
        [...entries, rider],
      ).demand.riding,
    ).toBe(1);
  });

  it("counts members with no entry as no reply", () => {
    expect(
      computeTransportSummary("there", memberIds, entries).demand.noReply,
    ).toBe(1);
  });

  it("ignores entries for the other direction", () => {
    const home = makeEntry({ direction: "home", uid: "uid-silent" });
    expect(
      computeTransportSummary("there", memberIds, [...entries, home]).demand
        .noReply,
    ).toBe(1);
  });

  it("ignores entries of people no longer on the trip", () => {
    const gone = makeEntry({ uid: "uid-gone" });
    expect(
      computeTransportSummary("there", memberIds, [...entries, gone]).demand
        .needRide,
    ).toBe(2);
  });
});

describe("computeTransportSummary — supply and gap", () => {
  it("lists drivers offering seats with riders and offers", () => {
    const rider = makeEntry({
      ridingWithUid: "uid-d",
      status: TransportationStatus.RidingWith,
      uid: "uid-a",
    });
    expect(
      computeTransportSummary("there", ["uid-d", "uid-a"], [DRIVER, rider])
        .drivers,
    ).toEqual([
      {
        offeredCount: 2,
        riderCount: 1,
        routeName: "I-90",
        seatCount: 3,
        uid: "uid-d",
      },
    ]);
  });

  it("is short by riders beyond the free seats", () => {
    const needing = ["uid-a", "uid-b", "uid-c", "uid-g", "uid-h"].map((uid) =>
      makeEntry({ uid }),
    );
    const memberIds = ["uid-d", ...needing.map((entry) => entry.uid)];
    expect(
      computeTransportSummary("there", memberIds, [DRIVER, ...needing])
        .gapCount,
    ).toBe(2);
  });

  it("counts every rider in a driver's car, as seat claims do", () => {
    const rider = makeEntry({
      ridingWithUid: "uid-d",
      status: TransportationStatus.RidingWith,
      uid: "uid-gone",
    });
    expect(
      computeTransportSummary("there", ["uid-d"], [DRIVER, rider]).drivers[0]
        ?.riderCount,
    ).toBe(1);
  });

  it("never reports a negative gap", () => {
    expect(
      computeTransportSummary(
        "there",
        ["uid-d", "uid-a"],
        [DRIVER, makeEntry({ uid: "uid-a" })],
      ).gapCount,
    ).toBe(0);
  });
});
