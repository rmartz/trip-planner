import { describe, expect, it, vi } from "vitest";
import { LodgingStatus } from "@/lib/types/lodging";
import { TripRole } from "@/lib/types/trip";
import { fakeFieldValue, makeLodgingFakeDb } from "./lodging-fake-db";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("firebase-admin/firestore", async (importActual) => ({
  ...(await importActual<typeof import("firebase-admin/firestore")>()),
  FieldValue: (await import("./lodging-fake-db")).fakeFieldValue,
}));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { removeMemberLodging } from "../lodging-membership";

const GONE_HOST = {
  guestCount: 2,
  invitedUids: ["uid-guest"],
  status: LodgingStatus.SecuredCapacity,
};
const SHARING_WITH_GONE = {
  sharingWithUid: "uid-gone",
  status: LodgingStatus.SharingWith,
};
const HOST = {
  guestCount: 2,
  invitedUids: ["uid-gone", "uid-other"],
  status: LodgingStatus.SecuredCapacity,
};

/** `uid-gone` has already been removed from the trip's members. */
function useFakeDb(lodging: Record<string, Record<string, unknown>>) {
  const fake = makeLodgingFakeDb({
    lodging,
    members: {
      "uid-guest": { role: TripRole.Guest },
      "uid-host": { role: TripRole.Planner },
      "uid-other": { role: TripRole.Guest },
    },
  });
  vi.mocked(getAdminFirestore).mockReturnValue(
    fake.db as unknown as ReturnType<typeof getAdminFirestore>,
  );
  const tripRef = fake.db.collection().doc() as unknown as Parameters<
    typeof removeMemberLodging
  >[0];
  return { ...fake, tripRef };
}

describe("removeMemberLodging — a member who needed a place leaves", () => {
  it("deletes their lodging record", async () => {
    const { lodging, tripRef } = useFakeDb({
      "uid-gone": { status: LodgingStatus.NeedLodging },
    });
    await removeMemberLodging(tripRef, "uid-gone");
    expect(lodging.has("uid-gone")).toBe(false);
  });

  it("recomputes the gap", async () => {
    const { tripRef, tripUpdates } = useFakeDb({
      "uid-gone": { status: LodgingStatus.NeedLodging },
      "uid-other": {
        status: LodgingStatus.SecuredPrivate,
        updatedAt: fakeFieldValue.serverTimestamp(),
      },
    });
    await removeMemberLodging(tripRef, "uid-gone");
    expect(tripUpdates).toEqual([{ gapCount: 0 }]);
  });
});

describe("removeMemberLodging — a host leaves", () => {
  it("sends their guests back to needing a place", async () => {
    const { lodging, tripRef } = useFakeDb({
      "uid-gone": GONE_HOST,
      "uid-guest": SHARING_WITH_GONE,
    });
    await removeMemberLodging(tripRef, "uid-gone");
    expect(lodging.get("uid-guest")?.["status"]).toBe(
      LodgingStatus.NeedLodging,
    );
  });

  it("clears the guests' link to the removed host", async () => {
    const { lodging, tripRef } = useFakeDb({
      "uid-gone": GONE_HOST,
      "uid-guest": SHARING_WITH_GONE,
    });
    await removeMemberLodging(tripRef, "uid-gone");
    expect(lodging.get("uid-guest")).not.toHaveProperty("sharingWithUid");
  });

  it("deletes the host's record, withdrawing their invitations", async () => {
    const { lodging, tripRef } = useFakeDb({
      "uid-gone": GONE_HOST,
      "uid-guest": SHARING_WITH_GONE,
    });
    await removeMemberLodging(tripRef, "uid-gone");
    expect(lodging.has("uid-gone")).toBe(false);
  });

  it("counts their guests in the gap again", async () => {
    const { tripRef, tripUpdates } = useFakeDb({
      "uid-gone": GONE_HOST,
      "uid-guest": SHARING_WITH_GONE,
    });
    await removeMemberLodging(tripRef, "uid-gone");
    expect(tripUpdates).toEqual([{ gapCount: 1 }]);
  });
});

describe("removeMemberLodging — a guest who was invited leaves", () => {
  it("drops them from the host's invitations", async () => {
    const { lodging, tripRef } = useFakeDb({ "uid-host": HOST });
    await removeMemberLodging(tripRef, "uid-gone");
    expect(lodging.get("uid-host")?.["invitedUids"]).toEqual(["uid-other"]);
  });

  // The host's offer counts every record staying with them, members or not,
  // so the stay record itself has to go for the bed to come free.
  it("deletes their stay with the host, freeing the bed", async () => {
    const { lodging, tripRef } = useFakeDb({
      "uid-gone": {
        sharingWithUid: "uid-host",
        status: LodgingStatus.SharingWith,
      },
      "uid-host": HOST,
    });
    await removeMemberLodging(tripRef, "uid-gone");
    expect(
      [...lodging.values()].some(
        (data) => data["sharingWithUid"] === "uid-host",
      ),
    ).toBe(false);
  });

  it("leaves a member who isn't staying with them alone", async () => {
    const own = {
      guestCount: 1,
      sharingWithUid: "uid-gone",
      status: LodgingStatus.SecuredCapacity,
    };
    const { lodging, tripRef } = useFakeDb({ "uid-host": own });
    await removeMemberLodging(tripRef, "uid-gone");
    expect(lodging.get("uid-host")).toEqual(own);
  });

  it("leaves hosts who didn't invite them untouched", async () => {
    const untouched = { ...HOST, invitedUids: ["uid-other"] };
    const { lodging, tripRef } = useFakeDb({ "uid-host": untouched });
    await removeMemberLodging(tripRef, "uid-gone");
    expect(lodging.get("uid-host")).toEqual(untouched);
  });
});
