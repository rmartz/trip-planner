import { beforeEach, describe, expect, it, vi } from "vitest";
import { LodgingStatus } from "@/lib/types/lodging";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError } from "../errors";
import { FAKE_NOW, fakeFieldValue, makeLodgingFakeDb } from "./lodging-fake-db";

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
import { respondToLodgingOffer } from "../lodging-status";

const STAMP = fakeFieldValue.serverTimestamp();

function useFakeDb(
  host: Record<string, unknown> = {},
  extraLodging: Record<string, Record<string, unknown>> = {},
  extraMemberIds: string[] = [],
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
      ...Object.fromEntries(
        extraMemberIds.map((id) => [id, { role: TripRole.Guest }]),
      ),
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

  it("touches the host's record on accept so concurrent accepts conflict", async () => {
    const { lodging } = useFakeDb({ updatedAt: "before" });
    await respondToLodgingOffer(
      "uid-guest",
      "trip-1",
      "stop-1",
      "uid-host",
      true,
    );
    const updatedAt = lodging.get("uid-host")?.["updatedAt"] as
      { toDate: () => Date } | undefined;
    expect(updatedAt?.toDate()).toEqual(FAKE_NOW);
  });

  it("rejects an accept from a member already staying elsewhere", async () => {
    useFakeDb(
      {},
      {
        "uid-guest": {
          sharingWithUid: "uid-other-host",
          status: LodgingStatus.SharingWith,
          updatedAt: STAMP,
        },
      },
    );
    await expect(
      respondToLodgingOffer("uid-guest", "trip-1", "stop-1", "uid-host", true),
    ).rejects.toThrow("Only members who need a place can accept an offer");
  });

  it("recomputes the trip's lodging gap from the stored records after accepting", async () => {
    const needsPlace = { status: LodgingStatus.NeedLodging, updatedAt: STAMP };
    const { tripUpdates } = useFakeDb(
      {},
      { "uid-a": needsPlace, "uid-b": needsPlace },
      ["uid-a", "uid-b"],
    );
    await respondToLodgingOffer(
      "uid-guest",
      "trip-1",
      "stop-1",
      "uid-host",
      true,
    );
    expect(tripUpdates).toEqual([{ gapCount: 2 }]);
  });
});

describe("respondToLodgingOffer — host notifications", () => {
  beforeEach(() => {
    vi.mocked(notifyLodgingChange).mockClear();
  });

  function notifiedTitle() {
    const [, , actorUid, recipients, title] =
      vi.mocked(notifyLodgingChange).mock.calls[0] ?? [];
    return { actorUid, recipients, title };
  }

  it("tells the host when a guest accepts", async () => {
    useFakeDb();
    await respondToLodgingOffer(
      "uid-guest",
      "trip-1",
      "stop-1",
      "uid-host",
      true,
    );
    expect(notifiedTitle()).toEqual({
      actorUid: "uid-guest",
      recipients: ["uid-host"],
      title: LODGING_NOTIFICATION_TITLES.accepted,
    });
  });

  it("tells the host when an invited guest declines", async () => {
    useFakeDb();
    await respondToLodgingOffer(
      "uid-guest",
      "trip-1",
      "stop-1",
      "uid-host",
      false,
    );
    expect(notifiedTitle().title).toBe(LODGING_NOTIFICATION_TITLES.declined);
  });

  it("tells the host when a staying guest leaves", async () => {
    useFakeDb(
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
    expect(notifiedTitle().title).toBe(LODGING_NOTIFICATION_TITLES.left);
  });

  it("sends nothing when the answer is refused", async () => {
    useFakeDb({ invitedUids: [] });
    await expect(
      respondToLodgingOffer("uid-guest", "trip-1", "stop-1", "uid-host", true),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(vi.mocked(notifyLodgingChange)).not.toHaveBeenCalled();
  });
});
