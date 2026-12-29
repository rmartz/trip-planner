import { describe, expect, it, vi } from "vitest";
import { LodgingStatus } from "@/lib/types/lodging";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError } from "../errors";
import { fakeFieldValue, makeLodgingFakeDb } from "./lodging-fake-db";
import type { LodgingFakeDbSeed } from "./lodging-fake-db";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("firebase-admin/firestore", async (importActual) => ({
  ...(await importActual<typeof import("firebase-admin/firestore")>()),
  FieldValue: (await import("./lodging-fake-db")).fakeFieldValue,
}));
vi.mock("../lodging-notifications", async (importActual) => ({
  ...(await importActual<typeof import("../lodging-notifications")>()),
  notifyLodgingChange: vi.fn(),
}));

import { getAdminFirestore } from "@/lib/firebase/admin";
import {
  LODGING_NOTIFICATION_TITLES,
  notifyLodgingChange,
} from "../lodging-notifications";
import { setOwnLodgingStatus } from "../lodging-status";

const STAMP = fakeFieldValue.serverTimestamp();

function useFakeDb(seed: Partial<LodgingFakeDbSeed> = {}) {
  const fake = makeLodgingFakeDb({
    members: {
      "uid-elsewhere": { role: TripRole.Guest },
      "uid-guest": { role: TripRole.Guest },
      "uid-host": { role: TripRole.Guest },
      "uid-invitee": { role: TripRole.Guest },
      "uid-own-place": { role: TripRole.Guest },
    },
    ...seed,
  });
  vi.mocked(getAdminFirestore).mockReturnValue(
    fake.db as unknown as ReturnType<typeof getAdminFirestore>,
  );
  return fake;
}

describe("setOwnLodgingStatus", () => {
  it("rejects a requester who is not a trip member", async () => {
    useFakeDb();
    await expect(
      setOwnLodgingStatus("uid-stranger", "trip-1", "stop-1", {
        status: LodgingStatus.NeedLodging,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("writes the member's own status", async () => {
    const { lodging } = useFakeDb();
    await setOwnLodgingStatus("uid-guest", "trip-1", "stop-1", {
      status: LodgingStatus.SecuredPrivate,
    });
    expect(lodging.get("uid-guest")?.["status"]).toBe(
      LodgingStatus.SecuredPrivate,
    );
  });

  it("stores the guest count when hosting", async () => {
    const { lodging } = useFakeDb();
    await setOwnLodgingStatus("uid-host", "trip-1", "stop-1", {
      guestCount: 3,
      status: LodgingStatus.SecuredCapacity,
    });
    expect(lodging.get("uid-host")).toMatchObject({
      guestCount: 3,
      invitedUids: [],
    });
  });

  it("rejects hosting without a valid guest count", async () => {
    useFakeDb();
    await expect(
      setOwnLodgingStatus("uid-host", "trip-1", "stop-1", {
        guestCount: 0,
        status: LodgingStatus.SecuredCapacity,
      }),
    ).rejects.toThrow("Guest count must be a whole number");
  });

  it("keeps existing invitations when a host changes their guest count", async () => {
    const { lodging } = useFakeDb({
      lodging: {
        "uid-host": {
          guestCount: 1,
          invitedUids: ["uid-guest"],
          status: LodgingStatus.SecuredCapacity,
          updatedAt: STAMP,
        },
      },
    });
    await setOwnLodgingStatus("uid-host", "trip-1", "stop-1", {
      guestCount: 2,
      status: LodgingStatus.SecuredCapacity,
    });
    expect(lodging.get("uid-host")?.["invitedUids"]).toEqual(["uid-guest"]);
  });

  it("rejects a guest count below the guests already sharing", async () => {
    useFakeDb({
      lodging: {
        "uid-guest": {
          sharingWithUid: "uid-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
        "uid-host": {
          guestCount: 2,
          status: LodgingStatus.SecuredCapacity,
          updatedAt: STAMP,
        },
        "uid-other": {
          sharingWithUid: "uid-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
      },
    });
    await expect(
      setOwnLodgingStatus("uid-host", "trip-1", "stop-1", {
        guestCount: 1,
        status: LodgingStatus.SecuredCapacity,
      }),
    ).rejects.toThrow("You already have 2 guests sharing with you");
  });

  it("sends a host's guests back to needing a place when they stop hosting", async () => {
    const { lodging } = useFakeDb({
      lodging: {
        "uid-guest": {
          sharingWithUid: "uid-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
        "uid-host": {
          guestCount: 2,
          status: LodgingStatus.SecuredCapacity,
          updatedAt: STAMP,
        },
      },
    });
    await setOwnLodgingStatus("uid-host", "trip-1", "stop-1", {
      status: LodgingStatus.SecuredPrivate,
    });
    expect(Object.keys(lodging.get("uid-guest") ?? {}).sort()).toEqual([
      "status",
      "updatedAt",
    ]);
    expect(lodging.get("uid-guest")?.["status"]).toBe(
      LodgingStatus.NeedLodging,
    );
  });

  it("tells the guests a host stops hosting that they need a place again", async () => {
    vi.mocked(notifyLodgingChange).mockClear();
    useFakeDb({
      lodging: {
        "uid-guest": {
          sharingWithUid: "uid-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
        "uid-host": {
          guestCount: 2,
          status: LodgingStatus.SecuredCapacity,
          updatedAt: STAMP,
        },
      },
    });
    await setOwnLodgingStatus("uid-host", "trip-1", "stop-1", {
      status: LodgingStatus.SecuredPrivate,
    });
    const [, , actorUid, recipients, title] =
      vi.mocked(notifyLodgingChange).mock.calls[0] ?? [];
    expect({ actorUid, recipients, title }).toEqual({
      actorUid: "uid-host",
      recipients: ["uid-guest"],
      title: LODGING_NOTIFICATION_TITLES.hostStopped,
    });
  });

  it("tells the members a host invited, but who hadn't accepted, that the invitation was withdrawn", async () => {
    vi.mocked(notifyLodgingChange).mockClear();
    useFakeDb({
      lodging: {
        "uid-guest": {
          sharingWithUid: "uid-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
        "uid-host": {
          guestCount: 2,
          invitedUids: ["uid-guest", "uid-invitee"],
          status: LodgingStatus.SecuredCapacity,
          updatedAt: STAMP,
        },
        "uid-invitee": {
          status: LodgingStatus.NeedLodging,
          updatedAt: STAMP,
        },
      },
    });
    await setOwnLodgingStatus("uid-host", "trip-1", "stop-1", {
      status: LodgingStatus.NeedLodging,
    });
    expect(vi.mocked(notifyLodgingChange)).toHaveBeenCalledWith(
      "trip-1",
      expect.anything(),
      "uid-host",
      ["uid-invitee"],
      LODGING_NOTIFICATION_TITLES.hostWithdrewInvite,
    );
  });

  it("doesn't tell invitees who no longer need a place or left the trip", async () => {
    vi.mocked(notifyLodgingChange).mockClear();
    useFakeDb({
      lodging: {
        "uid-elsewhere": {
          sharingWithUid: "uid-other-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
        "uid-host": {
          guestCount: 2,
          invitedUids: [
            "uid-elsewhere",
            "uid-own-place",
            "uid-no-record",
            "uid-removed",
            "uid-invitee",
          ],
          status: LodgingStatus.SecuredCapacity,
          updatedAt: STAMP,
        },
        "uid-invitee": {
          status: LodgingStatus.NeedLodging,
          updatedAt: STAMP,
        },
        "uid-own-place": {
          status: LodgingStatus.SecuredPrivate,
          updatedAt: STAMP,
        },
        // Still needs a place but is no longer on the trip.
        "uid-removed": {
          status: LodgingStatus.NeedLodging,
          updatedAt: STAMP,
        },
      },
    });
    await setOwnLodgingStatus("uid-host", "trip-1", "stop-1", {
      status: LodgingStatus.NeedLodging,
    });
    expect(vi.mocked(notifyLodgingChange)).toHaveBeenCalledWith(
      "trip-1",
      expect.anything(),
      "uid-host",
      ["uid-invitee"],
      LODGING_NOTIFICATION_TITLES.hostWithdrewInvite,
    );
  });

  it("withdraws invitations when a host switches to their own place", async () => {
    vi.mocked(notifyLodgingChange).mockClear();
    useFakeDb({
      lodging: {
        "uid-host": {
          guestCount: 2,
          invitedUids: ["uid-invitee"],
          status: LodgingStatus.SecuredCapacity,
          updatedAt: STAMP,
        },
        "uid-invitee": {
          status: LodgingStatus.NeedLodging,
          updatedAt: STAMP,
        },
      },
    });
    await setOwnLodgingStatus("uid-host", "trip-1", "stop-1", {
      status: LodgingStatus.SecuredPrivate,
    });
    expect(vi.mocked(notifyLodgingChange)).toHaveBeenCalledWith(
      "trip-1",
      expect.anything(),
      "uid-host",
      ["uid-invitee"],
      LODGING_NOTIFICATION_TITLES.hostWithdrewInvite,
    );
  });

  it("withdraws no invitations when a host only changes their beds", async () => {
    vi.mocked(notifyLodgingChange).mockClear();
    useFakeDb({
      lodging: {
        "uid-host": {
          guestCount: 2,
          invitedUids: ["uid-invitee"],
          status: LodgingStatus.SecuredCapacity,
          updatedAt: STAMP,
        },
      },
    });
    await setOwnLodgingStatus("uid-host", "trip-1", "stop-1", {
      guestCount: 3,
      status: LodgingStatus.SecuredCapacity,
    });
    expect(vi.mocked(notifyLodgingChange)).toHaveBeenCalledWith(
      "trip-1",
      expect.anything(),
      "uid-host",
      [],
      LODGING_NOTIFICATION_TITLES.hostWithdrewInvite,
    );
  });

  it("tells the host when a staying guest changes their own status", async () => {
    vi.mocked(notifyLodgingChange).mockClear();
    useFakeDb({
      lodging: {
        "uid-guest": {
          sharingWithUid: "uid-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
        "uid-host": {
          guestCount: 2,
          status: LodgingStatus.SecuredCapacity,
          updatedAt: STAMP,
        },
      },
    });
    await setOwnLodgingStatus("uid-guest", "trip-1", "stop-1", {
      status: LodgingStatus.SecuredPrivate,
    });
    expect(vi.mocked(notifyLodgingChange)).toHaveBeenCalledWith(
      "trip-1",
      expect.anything(),
      "uid-guest",
      ["uid-host"],
      LODGING_NOTIFICATION_TITLES.left,
    );
  });

  it("recomputes the trip's lodging gap", async () => {
    const { tripUpdates } = useFakeDb();
    await setOwnLodgingStatus("uid-guest", "trip-1", "stop-1", {
      status: LodgingStatus.NeedLodging,
    });
    expect(tripUpdates).toEqual([{ gapCount: 1 }]);
  });
});
