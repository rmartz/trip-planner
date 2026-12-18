import { beforeEach, describe, expect, it, vi } from "vitest";
import { LodgingStatus } from "@/lib/types/lodging";
import type { LodgingRecord } from "@/lib/types/lodging";
import { NotFoundError } from "../errors";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("@/lib/firebase/schema/lodging", () => ({
  firebaseToLodging: vi.fn(),
}));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { firebaseToLodging } from "@/lib/firebase/schema/lodging";
import { getLodgingForStop } from "../lodging";

interface MockDocSnapshot {
  id: string;
  data: () => Record<string, unknown>;
}

interface MockQuerySnapshot {
  docs: MockDocSnapshot[];
}

function makeRecord(overrides: Partial<LodgingRecord> = {}): LodgingRecord {
  return {
    uid: "uid-viewer",
    stopId: "stop-1",
    status: LodgingStatus.NeedLodging,
    updatedAt: new Date("2025-06-01T00:00:00.000Z"),
    ...overrides,
  };
}

describe("getLodgingForStop", () => {
  const memberGet = vi.fn();
  const stopGet = vi.fn();
  const ownDocGet = vi.fn();
  const invitedQueryGet = vi.fn();
  const guestsQueryGet = vi.fn();
  const firstWhere = vi.fn();
  const secondWhere = vi.fn();
  const tripCollection = vi.fn();
  const tripDoc = vi.fn();
  const stopDoc = vi.fn();
  const mockDb = { collection: tripCollection };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAdminFirestore).mockReturnValue(
      mockDb as unknown as ReturnType<typeof getAdminFirestore>,
    );

    // The invited-hosts query chains a second where(); the guests-sharing
    // query (for free beds) reads straight after the first.
    firstWhere.mockReturnValue({ get: guestsQueryGet, where: secondWhere });
    guestsQueryGet.mockResolvedValue({ docs: [] });
    secondWhere.mockReturnValue({ get: invitedQueryGet });

    const lodgingCollection = {
      doc: () => ({ get: ownDocGet }),
      where: firstWhere,
    };

    tripCollection.mockReturnValue({ doc: tripDoc });
    tripDoc.mockReturnValue({
      collection: (name: string) => {
        if (name === "members") {
          return { doc: () => ({ get: memberGet }) };
        }
        if (name === "stops") {
          return { doc: stopDoc };
        }
        return undefined;
      },
    });
    stopDoc.mockReturnValue({
      get: stopGet,
      collection: (name: string) => {
        if (name === "lodging") return lodgingCollection;
        return undefined;
      },
    });
  });

  it("throws when the requester is not a trip member", async () => {
    memberGet.mockResolvedValue({ exists: false });

    await expect(
      getLodgingForStop("uid-viewer", "trip-1", "stop-1"),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(ownDocGet).not.toHaveBeenCalled();
  });

  it("throws when the stop does not exist", async () => {
    memberGet.mockResolvedValue({ exists: true });
    stopGet.mockResolvedValue({ exists: false });

    await expect(
      getLodgingForStop("uid-viewer", "trip-1", "stop-missing"),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(ownDocGet).not.toHaveBeenCalled();
  });

  it("returns empty array when viewer has no lodging record", async () => {
    memberGet.mockResolvedValue({ exists: true });
    stopGet.mockResolvedValue({ exists: true });
    ownDocGet.mockResolvedValue({ exists: false });

    const records = await getLodgingForStop("uid-viewer", "trip-1", "stop-1");

    expect(records).toEqual([]);
    expect(firstWhere).not.toHaveBeenCalled();
  });

  it("returns only own record when viewer status is not NeedLodging", async () => {
    memberGet.mockResolvedValue({ exists: true });
    stopGet.mockResolvedValue({ exists: true });
    ownDocGet.mockResolvedValue({ exists: true, data: () => ({}) });
    vi.mocked(firebaseToLodging).mockReturnValue(
      makeRecord({ uid: "uid-viewer", status: LodgingStatus.SecuredPrivate }),
    );

    const records = await getLodgingForStop("uid-viewer", "trip-1", "stop-1");

    expect(records.map((r) => r.uid)).toEqual(["uid-viewer"]);
    expect(firstWhere).not.toHaveBeenCalled();
  });

  it("returns own record and invited SecuredCapacity records when viewer needs lodging", async () => {
    memberGet.mockResolvedValue({ exists: true });
    stopGet.mockResolvedValue({ exists: true });
    ownDocGet.mockResolvedValue({ exists: true, data: () => ({}) });
    vi.mocked(firebaseToLodging)
      .mockReturnValueOnce(
        makeRecord({ uid: "uid-viewer", status: LodgingStatus.NeedLodging }),
      )
      .mockReturnValueOnce(
        makeRecord({ uid: "uid-host", status: LodgingStatus.SecuredCapacity }),
      );
    invitedQueryGet.mockResolvedValue({
      docs: [{ id: "uid-host", data: () => ({}) }],
    } satisfies MockQuerySnapshot);

    const records = await getLodgingForStop("uid-viewer", "trip-1", "stop-1");

    expect(records.map((r) => r.uid)).toEqual(["uid-viewer", "uid-host"]);
    expect(firstWhere).toHaveBeenCalledWith(
      "status",
      "==",
      LodgingStatus.SecuredCapacity,
    );
    expect(secondWhere).toHaveBeenCalledWith(
      "invitedUids",
      "array-contains",
      "uid-viewer",
    );
  });

  it("gives each inviting host's free beds, net of guests already sharing", async () => {
    memberGet.mockResolvedValue({ exists: true });
    stopGet.mockResolvedValue({ exists: true });
    ownDocGet.mockResolvedValue({ exists: true, data: () => ({}) });
    vi.mocked(firebaseToLodging)
      .mockReturnValueOnce(
        makeRecord({ uid: "uid-viewer", status: LodgingStatus.NeedLodging }),
      )
      // The guests sharing at the stop are converted before the hosts.
      .mockReturnValueOnce(
        makeRecord({
          sharingWithUid: "uid-host",
          status: LodgingStatus.SharingWith,
          uid: "uid-a",
        }),
      )
      .mockReturnValueOnce(
        makeRecord({
          sharingWithUid: "uid-other",
          status: LodgingStatus.SharingWith,
          uid: "uid-b",
        }),
      )
      .mockReturnValueOnce(
        makeRecord({
          guestCount: 3,
          status: LodgingStatus.SecuredCapacity,
          uid: "uid-host",
        }),
      );
    invitedQueryGet.mockResolvedValue({
      docs: [{ id: "uid-host", data: () => ({}) }],
    } satisfies MockQuerySnapshot);
    guestsQueryGet.mockResolvedValue({
      docs: [
        { id: "uid-a", data: () => ({ sharingWithUid: "uid-host" }) },
        { id: "uid-b", data: () => ({ sharingWithUid: "uid-other" }) },
      ],
    } satisfies MockQuerySnapshot);

    const records = await getLodgingForStop("uid-viewer", "trip-1", "stop-1");

    expect(records[1]?.freeBedCount).toBe(2);
  });

  it("gives a hosting viewer their own spare beds, net of their guests", async () => {
    memberGet.mockResolvedValue({ exists: true });
    stopGet.mockResolvedValue({ exists: true });
    ownDocGet.mockResolvedValue({ exists: true, data: () => ({}) });
    vi.mocked(firebaseToLodging)
      .mockReturnValueOnce(
        makeRecord({ guestCount: 4, status: LodgingStatus.SecuredCapacity }),
      )
      .mockReturnValueOnce(
        makeRecord({
          sharingWithUid: "uid-viewer",
          status: LodgingStatus.SharingWith,
          uid: "uid-a",
        }),
      )
      .mockReturnValueOnce(
        makeRecord({
          sharingWithUid: "uid-other",
          status: LodgingStatus.SharingWith,
          uid: "uid-b",
        }),
      );
    guestsQueryGet.mockResolvedValue({
      docs: [
        { id: "uid-a", data: () => ({}) },
        { id: "uid-b", data: () => ({}) },
      ],
    } satisfies MockQuerySnapshot);

    const records = await getLodgingForStop("uid-viewer", "trip-1", "stop-1");

    expect(records[0]?.freeBedCount).toBe(3);
  });

  it("gives a hosting viewer the guests staying with them, and no others", async () => {
    memberGet.mockResolvedValue({ exists: true });
    stopGet.mockResolvedValue({ exists: true });
    ownDocGet.mockResolvedValue({ exists: true, data: () => ({}) });
    vi.mocked(firebaseToLodging)
      .mockReturnValueOnce(
        makeRecord({ guestCount: 4, status: LodgingStatus.SecuredCapacity }),
      )
      .mockReturnValueOnce(
        makeRecord({
          sharingWithUid: "uid-viewer",
          status: LodgingStatus.SharingWith,
          uid: "uid-a",
        }),
      )
      .mockReturnValueOnce(
        makeRecord({
          sharingWithUid: "uid-other",
          status: LodgingStatus.SharingWith,
          uid: "uid-b",
        }),
      );
    guestsQueryGet.mockResolvedValue({
      docs: [
        { id: "uid-a", data: () => ({}) },
        { id: "uid-b", data: () => ({}) },
      ],
    } satisfies MockQuerySnapshot);

    const records = await getLodgingForStop("uid-viewer", "trip-1", "stop-1");

    expect(records.slice(1).map((record) => record.uid)).toEqual(["uid-a"]);
  });

  it("returns own record and the host's record when sharing with a host", async () => {
    memberGet.mockResolvedValue({ exists: true });
    stopGet.mockResolvedValue({ exists: true });
    ownDocGet.mockResolvedValue({
      exists: true,
      id: "uid-host",
      data: () => ({}),
    });
    vi.mocked(firebaseToLodging)
      .mockReturnValueOnce(
        makeRecord({
          uid: "uid-viewer",
          status: LodgingStatus.SharingWith,
          sharingWithUid: "uid-host",
        }),
      )
      .mockReturnValueOnce(
        makeRecord({ uid: "uid-host", status: LodgingStatus.SecuredCapacity }),
      );

    const records = await getLodgingForStop("uid-viewer", "trip-1", "stop-1");

    expect(records.map((r) => r.uid)).toEqual(["uid-viewer", "uid-host"]);
  });
});
