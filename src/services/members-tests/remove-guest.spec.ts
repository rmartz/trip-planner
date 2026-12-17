import { beforeEach, describe, expect, it, vi } from "vitest";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError, PlannerOnlyError } from "../errors";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("@/lib/firebase/schema/non-account-member", () => ({
  firebaseToNonAccountMember: vi.fn(),
}));
vi.mock("@/lib/firebase/schema/trip", () => ({
  firebaseToTripMember: vi.fn(),
}));
vi.mock("../lodging-membership", () => ({
  removeMemberLodging: vi.fn(),
}));
vi.mock("../member-uids", () => ({
  removeMemberAndSyncUids: vi.fn(),
  syncTripMemberUids: vi.fn(),
}));
vi.mock("../transport-membership", () => ({
  removeMemberTransport: vi.fn(),
}));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { removeMemberAndSyncUids } from "../member-uids";
import { removeGuest } from "../members";
import { removeMemberTransport } from "../transport-membership";

function makeMockDb() {
  const memberGet = vi.fn();
  const nonAccountGet = vi.fn();
  const memberDocGet = vi.fn();
  const memberDocSet = vi.fn();
  const memberDocUpdate = vi.fn();
  const memberDocDelete = vi.fn();
  const nonAccountDocSet = vi.fn();
  const nonAccountDocGet = vi.fn();
  const userDocGet = vi.fn();
  const batchSet = vi.fn();
  const batchUpdate = vi.fn();
  const batchDelete = vi.fn();
  const batchCommit = vi.fn();

  const membersCollection = {
    get: memberGet,
    doc: vi.fn((id?: string) => ({
      id: id ?? "new-id",
      get: memberDocGet,
      set: memberDocSet,
      update: memberDocUpdate,
      delete: memberDocDelete,
    })),
  };

  const nonAccountCollection = {
    get: nonAccountGet,
    doc: vi.fn((id?: string) => ({
      id: id ?? "new-nonaccount-id",
      get: nonAccountDocGet,
      set: nonAccountDocSet,
    })),
  };

  const usersCollection = {
    doc: vi.fn(() => ({
      get: userDocGet,
    })),
  };

  const tripDoc = {
    collection: vi.fn((name: string) => {
      if (name === "members") return membersCollection;
      if (name === "nonAccountMembers") return nonAccountCollection;
      return {};
    }),
  };

  const tripsCollection = {
    doc: vi.fn(() => tripDoc),
  };

  const mockDb = {
    collection: vi.fn((name: string) => {
      if (name === "users") return usersCollection;
      return tripsCollection;
    }),
    batch: vi.fn(() => ({
      set: batchSet,
      update: batchUpdate,
      delete: batchDelete,
      commit: batchCommit,
    })),
  };

  return {
    mockDb,
    memberGet,
    nonAccountGet,
    memberDocGet,
    memberDocSet,
    memberDocUpdate,
    memberDocDelete,
    nonAccountDocSet,
    nonAccountDocGet,
    userDocGet,
    membersCollection,
    nonAccountCollection,
    usersCollection,
    batchSet,
    batchUpdate,
    batchDelete,
    batchCommit,
  };
}

describe("removeGuest", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when requester is not a Planner", async () => {
    const { mockDb, memberDocGet } = makeMockDb();
    vi.mocked(getAdminFirestore).mockReturnValue(
      mockDb as unknown as ReturnType<typeof getAdminFirestore>,
    );

    memberDocGet.mockResolvedValue({
      exists: true,
      data: () => ({ role: TripRole.Guest }),
    });

    await expect(
      removeGuest("guest-uid", "trip-1", "target-uid"),
    ).rejects.toThrow(PlannerOnlyError);
  });

  it("removes the ex-member atomically via removeMemberAndSyncUids", async () => {
    const { mockDb, memberDocGet, memberDocDelete } = makeMockDb();
    vi.mocked(getAdminFirestore).mockReturnValue(
      mockDb as unknown as ReturnType<typeof getAdminFirestore>,
    );

    memberDocGet
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Planner }),
      })
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Guest }),
      });

    await removeGuest("planner-uid", "trip-1", "target-uid");

    // removeGuest delegates the delete + fan-out to the single atomic helper;
    // it must not delete the member doc as a separate, non-atomic step.
    expect(removeMemberAndSyncUids).toHaveBeenCalledWith(
      mockDb,
      "trip-1",
      "target-uid",
    );
    expect(memberDocDelete).not.toHaveBeenCalled();
  });

  it("clears the member out of transport before removing them", async () => {
    const { mockDb, memberDocGet } = makeMockDb();
    vi.mocked(getAdminFirestore).mockReturnValue(
      mockDb as unknown as ReturnType<typeof getAdminFirestore>,
    );
    memberDocGet
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Planner }),
      })
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Guest }),
      });

    await removeGuest("planner-uid", "trip-1", "target-uid");

    const [removeOrder] = vi.mocked(removeMemberAndSyncUids).mock
      .invocationCallOrder;
    const [transportOrder] = vi.mocked(removeMemberTransport).mock
      .invocationCallOrder;
    expect(transportOrder).toBeLessThan(removeOrder ?? 0);
  });

  it("clears their transport again once they're removed", async () => {
    const { mockDb, memberDocGet } = makeMockDb();
    vi.mocked(getAdminFirestore).mockReturnValue(
      mockDb as unknown as ReturnType<typeof getAdminFirestore>,
    );
    memberDocGet
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Planner }),
      })
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Guest }),
      });

    await removeGuest("planner-uid", "trip-1", "target-uid");

    const [removeOrder] = vi.mocked(removeMemberAndSyncUids).mock
      .invocationCallOrder;
    const lastTransportOrder = vi
      .mocked(removeMemberTransport)
      .mock.invocationCallOrder.at(-1);
    expect(lastTransportOrder).toBeGreaterThan(removeOrder ?? Infinity);
  });

  it("clears the removed member's transport, not the requester's", async () => {
    const { mockDb, memberDocGet } = makeMockDb();
    vi.mocked(getAdminFirestore).mockReturnValue(
      mockDb as unknown as ReturnType<typeof getAdminFirestore>,
    );
    memberDocGet
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Planner }),
      })
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Guest }),
      });

    await removeGuest("planner-uid", "trip-1", "target-uid");

    expect(removeMemberTransport).toHaveBeenCalledWith(
      expect.anything(),
      "target-uid",
    );
  });

  it("keeps the member when clearing their transport fails, so it can be retried", async () => {
    const { mockDb, memberDocGet } = makeMockDb();
    vi.mocked(getAdminFirestore).mockReturnValue(
      mockDb as unknown as ReturnType<typeof getAdminFirestore>,
    );
    memberDocGet
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Planner }),
      })
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Guest }),
      });
    vi.mocked(removeMemberTransport).mockRejectedValueOnce(
      new Error("transaction failed"),
    );

    await expect(
      removeGuest("planner-uid", "trip-1", "target-uid"),
    ).rejects.toThrow("transaction failed");
    expect(removeMemberAndSyncUids).not.toHaveBeenCalled();
  });

  it("does not touch transport when the target is not a Guest", async () => {
    const { mockDb, memberDocGet } = makeMockDb();
    vi.mocked(getAdminFirestore).mockReturnValue(
      mockDb as unknown as ReturnType<typeof getAdminFirestore>,
    );
    memberDocGet
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Planner }),
      })
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Planner }),
      });

    await expect(
      removeGuest("planner-uid", "trip-1", "target-uid"),
    ).rejects.toThrow(NotFoundError);
    expect(removeMemberTransport).not.toHaveBeenCalled();
  });

  it("throws when target member does not exist or is not a Guest", async () => {
    const { mockDb, memberDocGet } = makeMockDb();
    vi.mocked(getAdminFirestore).mockReturnValue(
      mockDb as unknown as ReturnType<typeof getAdminFirestore>,
    );

    memberDocGet
      .mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: TripRole.Planner }),
      })
      .mockResolvedValueOnce({ exists: false });

    await expect(
      removeGuest("planner-uid", "trip-1", "target-uid"),
    ).rejects.toThrow(NotFoundError);
  });
});
