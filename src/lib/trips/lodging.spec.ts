import { describe, expect, it } from "vitest";
import { LodgingStatus } from "@/lib/types/lodging";
import type { LodgingRecord } from "@/lib/types/lodging";
import { computeLodgingOverview, countAcceptedGuests } from "./lodging";

function makeLodgingRecord(
  uid: string,
  status: LodgingStatus,
  overrides: Partial<LodgingRecord> = {},
): LodgingRecord {
  return {
    uid,
    stopId: "stop-1",
    status,
    updatedAt: new Date("2027-01-01T00:00:00Z"),
    ...overrides,
  };
}

describe("countAcceptedGuests", () => {
  it("counts only guests sharing with that host", () => {
    const records = [
      makeLodgingRecord("a", LodgingStatus.SharingWith, {
        sharingWithUid: "host",
      }),
      makeLodgingRecord("b", LodgingStatus.SharingWith, {
        sharingWithUid: "other",
      }),
      makeLodgingRecord("c", LodgingStatus.NeedLodging),
    ];
    expect(countAcceptedGuests("host", records)).toBe(1);
  });
});

describe("computeLodgingOverview", () => {
  it("counts each status and members without a record", () => {
    const overview = computeLodgingOverview(
      ["need", "own", "host", "share", "silent"],
      [
        makeLodgingRecord("need", LodgingStatus.NeedLodging),
        makeLodgingRecord("own", LodgingStatus.SecuredPrivate),
        makeLodgingRecord("host", LodgingStatus.SecuredCapacity, {
          guestCount: 2,
        }),
        makeLodgingRecord("share", LodgingStatus.SharingWith, {
          sharingWithUid: "host",
        }),
      ],
    );
    expect(overview.demand).toEqual({
      haveOwn: 2,
      needLodging: 1,
      noReply: 1,
      sharing: 1,
    });
  });

  it("ignores records of people no longer on the trip", () => {
    const overview = computeLodgingOverview(
      ["need"],
      [
        makeLodgingRecord("need", LodgingStatus.NeedLodging),
        makeLodgingRecord("gone", LodgingStatus.NeedLodging),
      ],
    );
    expect(overview.demand.needLodging).toBe(1);
  });

  it("reports each host's capacity, accepted and invited guests", () => {
    const overview = computeLodgingOverview(
      ["host", "share"],
      [
        makeLodgingRecord("host", LodgingStatus.SecuredCapacity, {
          guestCount: 3,
          invitedUids: ["share", "x"],
        }),
        makeLodgingRecord("share", LodgingStatus.SharingWith, {
          sharingWithUid: "host",
        }),
      ],
    );
    expect(overview.hosts).toEqual([
      { acceptedCount: 1, guestCount: 3, invitedCount: 2, uid: "host" },
    ]);
  });

  it("counts members needing a bed beyond the spare beds as the gap", () => {
    const overview = computeLodgingOverview(
      ["host", "share", "n1", "n2", "n3"],
      [
        makeLodgingRecord("host", LodgingStatus.SecuredCapacity, {
          guestCount: 2,
        }),
        makeLodgingRecord("share", LodgingStatus.SharingWith, {
          sharingWithUid: "host",
        }),
        makeLodgingRecord("n1", LodgingStatus.NeedLodging),
        makeLodgingRecord("n2", LodgingStatus.NeedLodging),
        makeLodgingRecord("n3", LodgingStatus.NeedLodging),
      ],
    );
    expect(overview.gapCount).toBe(2);
  });

  it("never reports a negative gap", () => {
    const overview = computeLodgingOverview(
      ["host"],
      [
        makeLodgingRecord("host", LodgingStatus.SecuredCapacity, {
          guestCount: 4,
        }),
      ],
    );
    expect(overview.gapCount).toBe(0);
  });
});
