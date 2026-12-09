import { describe, expect, it } from "vitest";
import {
  type TransportationEntry,
  TransportationStatus,
} from "@/lib/types/transportation";
import {
  makeGuestDirectionSummaries,
  makePlannerDirectionSummaries,
} from "./transport-summaries";
import type {
  MemberTransportData,
  TransportOverviewData,
} from "./use-transport";

function makeEntry(
  overrides: Partial<TransportationEntry> = {},
): TransportationEntry {
  return {
    direction: "there",
    entryId: "entry-1",
    routeName: "Coast road",
    status: TransportationStatus.DrivingWithSeats,
    uid: "driver-1",
    ...overrides,
  };
}

function makeMemberData(
  overrides: Partial<MemberTransportData> = {},
): MemberTransportData {
  return { entries: [], seatsLeftByEntryId: {}, ...overrides };
}

const NAMES = new Map([
  ["driver-1", "Marco"],
  ["me", "Me"],
]);

describe("makeGuestDirectionSummaries", () => {
  it("returns both directions, there first", () => {
    const result = makeGuestDirectionSummaries(makeMemberData(), "me", NAMES);
    expect(result.map((summary) => summary.direction)).toEqual([
      "there",
      "home",
    ]);
  });

  it("lists a seat-offering driver as a pending offer", () => {
    const data = makeMemberData({
      entries: [makeEntry({ entryId: "e-1", routeName: "Coast road" })],
      seatsLeftByEntryId: { "e-1": 2 },
    });
    expect(makeGuestDirectionSummaries(data, "me", NAMES)[0]?.offers).toEqual([
      {
        driverName: "Marco",
        driverUid: "driver-1",
        routeName: "Coast road",
        seatsLeft: 2,
        status: "pending",
      },
    ]);
  });

  it("marks the offer the member rides with as riding", () => {
    const data = makeMemberData({
      entries: [
        makeEntry(),
        makeEntry({
          entryId: "mine",
          ridingWithUid: "driver-1",
          status: TransportationStatus.RidingWith,
          uid: "me",
        }),
      ],
    });
    expect(
      makeGuestDirectionSummaries(data, "me", NAMES)[0]?.offers[0]?.status,
    ).toBe("riding");
  });

  it("keeps offers separate per direction", () => {
    const data = makeMemberData({
      entries: [makeEntry({ direction: "home" })],
    });
    expect(makeGuestDirectionSummaries(data, "me", NAMES)[0]?.offers).toEqual(
      [],
    );
  });

  it("excludes the member's own seat offer", () => {
    const data = makeMemberData({ entries: [makeEntry({ uid: "me" })] });
    expect(makeGuestDirectionSummaries(data, "me", NAMES)[0]?.offers).toEqual(
      [],
    );
  });

  it("excludes drivers who are not offering seats", () => {
    const data = makeMemberData({
      entries: [makeEntry({ status: TransportationStatus.Driving })],
    });
    expect(makeGuestDirectionSummaries(data, "me", NAMES)[0]?.offers).toEqual(
      [],
    );
  });

  it("falls back to the uid when a driver has no name", () => {
    const data = makeMemberData({
      entries: [makeEntry({ uid: "stranger" })],
    });
    expect(
      makeGuestDirectionSummaries(data, "me", NAMES)[0]?.offers[0]?.driverName,
    ).toBe("stranger");
  });

  it("treats a missing seats-left figure as no seats", () => {
    const data = makeMemberData({ entries: [makeEntry()] });
    expect(
      makeGuestDirectionSummaries(data, "me", NAMES)[0]?.offers[0]?.seatsLeft,
    ).toBe(0);
  });
});

function makeOverview(
  overrides: Partial<TransportOverviewData> = {},
): TransportOverviewData {
  return {
    directions: [
      {
        demand: { driving: 1, haveOwn: 2, needRide: 3, noReply: 4, riding: 0 },
        direction: "there",
        drivers: [
          {
            offeredCount: 2,
            riderCount: 1,
            routeName: "Coast road",
            seatCount: 4,
            uid: "driver-1",
          },
        ],
        gapCount: 5,
      },
    ],
    entries: [],
    nonAccountMemberIds: [],
    ...overrides,
  };
}

const MEMBERS = [
  { name: "Marco", uid: "driver-1" },
  { name: "Riley", nonAccount: true, uid: "nam-riley" },
];

describe("makePlannerDirectionSummaries", () => {
  it("passes demand and gap through", () => {
    const [summary] = makePlannerDirectionSummaries(makeOverview(), MEMBERS);
    expect(summary).toMatchObject({
      demand: { driving: 1, haveOwn: 2, needRide: 3, noReply: 4, riding: 0 },
      direction: "there",
      gapCount: 5,
    });
  });

  it("names a driver and computes their free seats", () => {
    const [summary] = makePlannerDirectionSummaries(makeOverview(), MEMBERS);
    expect(summary?.drivers[0]).toEqual({
      driverName: "Marco",
      offeredCount: 2,
      routeName: "Coast road",
      seatCount: 4,
      seatsLeft: 3,
      uid: "driver-1",
    });
  });

  it("never reports negative free seats", () => {
    const overview = makeOverview();
    const driver = overview.directions[0]?.drivers[0];
    if (driver) driver.riderCount = 6;
    const [summary] = makePlannerDirectionSummaries(overview, MEMBERS);
    expect(summary?.drivers[0]?.seatsLeft).toBe(0);
  });

  it("falls back to the uid for an unknown driver", () => {
    const [summary] = makePlannerDirectionSummaries(makeOverview(), []);
    expect(summary?.drivers[0]?.driverName).toBe("driver-1");
  });

  it("lists non-account members as not sorted without an entry", () => {
    const overview = makeOverview({ nonAccountMemberIds: ["nam-riley"] });
    const [summary] = makePlannerDirectionSummaries(overview, MEMBERS);
    expect(summary?.nonAccountMembers).toEqual([
      { memberId: "nam-riley", name: "Riley", sortedOwnTransport: false },
    ]);
  });

  it("marks a non-account member sorted when making their own way", () => {
    const overview = makeOverview({
      entries: [
        makeEntry({
          status: TransportationStatus.FlyingOrOther,
          uid: "nam-riley",
        }),
      ],
      nonAccountMemberIds: ["nam-riley"],
    });
    const [summary] = makePlannerDirectionSummaries(overview, MEMBERS);
    expect(summary?.nonAccountMembers[0]?.sortedOwnTransport).toBe(true);
  });

  it("ignores a non-account member's entry for another direction", () => {
    const overview = makeOverview({
      entries: [
        makeEntry({
          direction: "home",
          status: TransportationStatus.FlyingOrOther,
          uid: "nam-riley",
        }),
      ],
      nonAccountMemberIds: ["nam-riley"],
    });
    const [summary] = makePlannerDirectionSummaries(overview, MEMBERS);
    expect(summary?.nonAccountMembers[0]?.sortedOwnTransport).toBe(false);
  });
});
