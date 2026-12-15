import { describe, expect, it } from "vitest";
import { LodgingStatus } from "@/lib/types/lodging";
import type { LodgingRecord } from "@/lib/types/lodging";
import type { Stop } from "@/lib/types/trip";
import { LodgingGuestOfferStatus } from "./LodgingGuestOverviewView";
import {
  makeGuestStopSummary,
  makePlannerStopSummary,
} from "./lodging-summaries";

const STOP: Stop = {
  endDate: new Date("2027-01-12T00:00:00Z"),
  memberUids: ["me", "host"],
  name: "Seattle",
  order: 0,
  startDate: new Date("2027-01-07T00:00:00Z"),
  stopId: "stop-1",
  tripId: "trip-1",
};

function makeLodgingRecord(
  uid: string,
  status: LodgingStatus,
  overrides: Partial<LodgingRecord> = {},
): LodgingRecord {
  return {
    status,
    stopId: "stop-1",
    uid,
    updatedAt: new Date("2027-01-01T00:00:00Z"),
    ...overrides,
  };
}

const NAMES = new Map([["host", "Sam"]]);

describe("makeGuestStopSummary", () => {
  it("lists an inviting host as a pending offer", () => {
    const summary = makeGuestStopSummary(
      STOP,
      [
        makeLodgingRecord("me", LodgingStatus.NeedLodging),
        makeLodgingRecord("host", LodgingStatus.SecuredCapacity, {
          freeBedCount: 1,
          guestCount: 3,
        }),
      ],
      "me",
      NAMES,
    );
    expect(summary.offers).toEqual([
      {
        bedCount: 1,
        hostName: "Sam",
        offerId: "host",
        offerLabel: "Seattle",
        status: LodgingGuestOfferStatus.Pending,
      },
    ]);
  });

  it("marks the host the member is staying with as accepted", () => {
    const summary = makeGuestStopSummary(
      STOP,
      [
        makeLodgingRecord("me", LodgingStatus.SharingWith, {
          sharingWithUid: "host",
        }),
        makeLodgingRecord("host", LodgingStatus.SecuredCapacity),
      ],
      "me",
      NAMES,
    );
    expect(summary.offers[0]?.status).toBe(LodgingGuestOfferStatus.Accepted);
  });

  it("treats a host's own place as sorted", () => {
    const summary = makeGuestStopSummary(
      STOP,
      [makeLodgingRecord("me", LodgingStatus.SecuredCapacity)],
      "me",
      NAMES,
    );
    expect(summary.sortedOwnLodging).toBe(true);
  });
});

describe("makePlannerStopSummary", () => {
  const overview = {
    demand: { haveOwn: 1, needLodging: 2, noReply: 0, sharing: 1 },
    gapCount: 1,
    hosts: [{ acceptedCount: 1, guestCount: 3, invitedCount: 2, uid: "host" }],
    records: [makeLodgingRecord("nam-riley", LodgingStatus.SecuredPrivate)],
  };

  it("reports each host's remaining spare beds", () => {
    const summary = makePlannerStopSummary(STOP, overview, [
      { name: "Sam", uid: "host" },
    ]);
    expect(summary.supply[0]?.bedCount).toBe(2);
  });

  it("marks non-account members with their own place as sorted", () => {
    const summary = makePlannerStopSummary(STOP, overview, [
      { name: "Riley", nonAccount: true, uid: "nam-riley" },
    ]);
    expect(summary.nonAccountMembers).toEqual([
      { memberId: "nam-riley", name: "Riley", sortedOwnLodging: true },
    ]);
  });
});
