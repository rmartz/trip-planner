import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("../legs", () => ({ getLegsForTrip: vi.fn() }));
vi.mock("../transportation", () => ({
  computeLegSummary: vi.fn(),
  getTransportationEntriesForTrip: vi.fn(),
}));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { getTripParticipantIds } from "../trips";

let subcollections: Record<string, { id: string }[]> = {};
const collection = vi.fn(() => ({
  doc: vi.fn(() => ({
    collection: vi.fn((name: string) => ({
      get: vi.fn(() => Promise.resolve({ docs: subcollections[name] ?? [] })),
    })),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  subcollections = {};
  vi.mocked(getAdminFirestore).mockReturnValue({
    collection,
  } as unknown as ReturnType<typeof getAdminFirestore>);
});

describe("getTripParticipantIds", () => {
  it("returns account and non-account member IDs together", async () => {
    subcollections["members"] = [{ id: "uid-1" }, { id: "uid-2" }];
    subcollections["nonAccountMembers"] = [{ id: "nam-1" }];

    await expect(getTripParticipantIds("trip-1")).resolves.toEqual([
      "uid-1",
      "uid-2",
      "nam-1",
    ]);
  });
});
