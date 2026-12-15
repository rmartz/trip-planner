import { beforeEach, describe, expect, it, vi } from "vitest";
import { Timestamp } from "firebase-admin/firestore";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("../legs", () => ({ getLegsForTrip: vi.fn() }));
vi.mock("../transportation", () => ({
  computeLegSummary: vi.fn(),
  getTransportationEntriesForTrip: vi.fn(),
}));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { createTripForUser } from "../trips";

describe("createTripForUser — seeds the memberUids invariant", () => {
  const batchSet = vi.fn();
  const batchCommit = vi.fn();
  const memberRef = { id: "creator-uid" };
  const stopRef = { id: "new-stop-id" };
  const subcollection = vi.fn((name: string) => ({
    doc: vi.fn(() => (name === "stops" ? stopRef : memberRef)),
  }));
  const tripRef = { id: "new-trip-id", collection: subcollection };
  const mockDb = {
    collection: vi.fn(() => ({ doc: vi.fn(() => tripRef) })),
    batch: vi.fn(() => ({ set: batchSet, commit: batchCommit })),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAdminFirestore).mockReturnValue(
      mockDb as unknown as ReturnType<typeof getAdminFirestore>,
    );
    batchCommit.mockResolvedValue(undefined);
  });

  it("writes the creator uid into memberUids on the trip document", async () => {
    await createTripForUser(
      "creator-uid",
      "Alps Trip",
      new Date("2025-07-01T00:00:00Z"),
      new Date("2025-07-08T00:00:00Z"),
    );

    const tripWrite = batchSet.mock.calls.find((call) => call[0] === tripRef);
    expect(tripWrite?.[1]).toEqual(
      expect.objectContaining({ memberUids: ["creator-uid"] }),
    );
  });

  it("creates the trip's single stop with its name, dates and memberUids", async () => {
    const startDate = new Date("2025-07-01T00:00:00Z");
    const endDate = new Date("2025-07-08T00:00:00Z");
    await createTripForUser("creator-uid", "Alps Trip", startDate, endDate);

    const stopWrite = batchSet.mock.calls.find((call) => call[0] === stopRef);
    expect(stopWrite?.[1]).toEqual({
      name: "Alps Trip",
      startDate: Timestamp.fromDate(startDate),
      endDate: Timestamp.fromDate(endDate),
      order: 0,
      memberUids: ["creator-uid"],
    });
  });
});
