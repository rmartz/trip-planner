import { describe, expect, it, vi } from "vitest";
import { LodgingStatus } from "@/lib/types/lodging";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError } from "../errors";
import { fakeFieldValue, makeLodgingFakeDb } from "./lodging-fake-db";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("firebase-admin/firestore", async (importActual) => ({
  ...(await importActual<typeof import("firebase-admin/firestore")>()),
  FieldValue: (await import("./lodging-fake-db")).fakeFieldValue,
}));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { respondToLodgingOffer } from "../lodging-status";

const STAMP = fakeFieldValue.serverTimestamp();

function useFakeDb(
  host: Record<string, unknown> = {},
  extraLodging: Record<string, Record<string, unknown>> = {},
) {
  const fake = makeLodgingFakeDb({
    lodging: {
      "uid-guest": { status: LodgingStatus.NeedLodging, updatedAt: STAMP },
      "uid-host": {
        guestCount: 1,
        invitedUids: ["uid-guest"],
        status: LodgingStatus.SecuredCapacity,
        updatedAt: STAMP,
        ...host,
      },
      ...extraLodging,
    },
    members: {
      "uid-guest": { role: TripRole.Guest },
      "uid-host": { role: TripRole.Guest },
    },
  });
  vi.mocked(getAdminFirestore).mockReturnValue(
    fake.db as unknown as ReturnType<typeof getAdminFirestore>,
  );
  return fake;
}

describe("respondToLodgingOffer", () => {
  it("shares with the host on accept", async () => {
    const { lodging } = useFakeDb();
    await respondToLodgingOffer(
      "uid-guest",
      "trip-1",
      "stop-1",
      "uid-host",
      true,
    );
    expect(lodging.get("uid-guest")).toMatchObject({
      sharingWithUid: "uid-host",
      status: LodgingStatus.SharingWith,
    });
  });

  it("withdraws the invitation on decline", async () => {
    const { lodging } = useFakeDb();
    await respondToLodgingOffer(
      "uid-guest",
      "trip-1",
      "stop-1",
      "uid-host",
      false,
    );
    expect(lodging.get("uid-host")?.["invitedUids"]).toEqual([]);
  });

  it("gives the bed back when declining the host the member stays with", async () => {
    const { lodging } = useFakeDb(
      {},
      {
        "uid-guest": {
          sharingWithUid: "uid-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
      },
    );
    await respondToLodgingOffer(
      "uid-guest",
      "trip-1",
      "stop-1",
      "uid-host",
      false,
    );
    expect(lodging.get("uid-guest")?.["status"]).toBe(
      LodgingStatus.NeedLodging,
    );
  });

  it("lets a guest leave a host who has since dropped their invitation", async () => {
    const { lodging } = useFakeDb(
      { invitedUids: [] },
      {
        "uid-guest": {
          sharingWithUid: "uid-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
      },
    );
    await respondToLodgingOffer(
      "uid-guest",
      "trip-1",
      "stop-1",
      "uid-host",
      false,
    );
    expect(lodging.get("uid-guest")?.["status"]).toBe(
      LodgingStatus.NeedLodging,
    );
  });

  it("rejects an offer the member was not invited to", async () => {
    useFakeDb({ invitedUids: [] });
    await expect(
      respondToLodgingOffer("uid-guest", "trip-1", "stop-1", "uid-host", true),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects accepting a full offer", async () => {
    useFakeDb(
      { invitedUids: ["uid-guest", "uid-other"] },
      {
        "uid-other": {
          sharingWithUid: "uid-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
      },
    );
    await expect(
      respondToLodgingOffer("uid-guest", "trip-1", "stop-1", "uid-host", true),
    ).rejects.toThrow("This offer is full");
  });

  it("recomputes the trip's lodging gap after accepting", async () => {
    const { tripUpdates } = useFakeDb();
    await respondToLodgingOffer(
      "uid-guest",
      "trip-1",
      "stop-1",
      "uid-host",
      true,
    );
    expect(tripUpdates).toEqual([{ gapCount: 0 }]);
  });
});
