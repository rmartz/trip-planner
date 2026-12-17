import { beforeEach, describe, expect, it, vi } from "vitest";
import { TripRole } from "@/lib/types/trip";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("../lodging-membership", () => ({ removeMemberLodging: vi.fn() }));
vi.mock("../member-uids", () => ({ removeMemberAndSyncUids: vi.fn() }));
vi.mock("../transport-membership", () => ({ removeMemberTransport: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { removeMemberLodging } from "../lodging-membership";
import { removeMemberAndSyncUids } from "../member-uids";
import { removeGuest } from "../members";
import { removeMemberTransport } from "../transport-membership";

const ROLES: Record<string, TripRole> = {
  "guest-uid": TripRole.Guest,
  "planner-uid": TripRole.Planner,
};

function useMembers() {
  const tripRef = {
    collection: () => ({
      doc: (uid: string) => ({
        get: () =>
          Promise.resolve({
            data: () => ({ role: ROLES[uid] }),
            exists: uid in ROLES,
          }),
      }),
    }),
  };
  vi.mocked(getAdminFirestore).mockReturnValue({
    collection: () => ({ doc: () => tripRef }),
  } as unknown as ReturnType<typeof getAdminFirestore>);
}

describe("removeGuest — lodging", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useMembers();
  });

  it("clears the member out of lodging before removing them", async () => {
    await removeGuest("planner-uid", "trip-1", "guest-uid");

    const [lodgingOrder] =
      vi.mocked(removeMemberLodging).mock.invocationCallOrder;
    const [removeOrder] = vi.mocked(removeMemberAndSyncUids).mock
      .invocationCallOrder;
    expect(lodgingOrder).toBeLessThan(removeOrder ?? 0);
  });

  it("clears their lodging again once they're removed", async () => {
    await removeGuest("planner-uid", "trip-1", "guest-uid");

    const [removeOrder] = vi.mocked(removeMemberAndSyncUids).mock
      .invocationCallOrder;
    const lastLodgingOrder = vi
      .mocked(removeMemberLodging)
      .mock.invocationCallOrder.at(-1);
    expect(lastLodgingOrder).toBeGreaterThan(removeOrder ?? Infinity);
  });

  it("clears the removed member's lodging, not the requester's", async () => {
    await removeGuest("planner-uid", "trip-1", "guest-uid");

    expect(removeMemberLodging).toHaveBeenCalledWith(
      expect.anything(),
      "guest-uid",
    );
  });

  it("keeps the member when clearing their lodging fails, so it can be retried", async () => {
    vi.mocked(removeMemberLodging).mockRejectedValueOnce(
      new Error("transaction failed"),
    );

    await expect(
      removeGuest("planner-uid", "trip-1", "guest-uid"),
    ).rejects.toThrow("transaction failed");
    expect(removeMemberAndSyncUids).not.toHaveBeenCalled();
  });

  it("still succeeds when the cleanup after the removal fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(removeMemberLodging)
      .mockResolvedValueOnce()
      .mockRejectedValueOnce(new Error("transaction failed"));

    await expect(
      removeGuest("planner-uid", "trip-1", "guest-uid"),
    ).resolves.toBeUndefined();
  });

  it("still clears lodging after the removal when transport fails there", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(removeMemberTransport)
      .mockResolvedValueOnce()
      .mockRejectedValueOnce(new Error("transaction failed"));

    await removeGuest("planner-uid", "trip-1", "guest-uid");

    expect(removeMemberLodging).toHaveBeenCalledTimes(2);
  });
});
