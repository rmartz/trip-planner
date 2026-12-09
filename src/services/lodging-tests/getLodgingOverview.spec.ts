import { describe, expect, it, vi } from "vitest";
import { LodgingStatus } from "@/lib/types/lodging";
import { TripRole } from "@/lib/types/trip";
import { PlannerOnlyError } from "../errors";
import { fakeFieldValue, makeLodgingFakeDb } from "./lodging-fake-db";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { getLodgingOverview } from "../lodging-overview";

function useFakeDb() {
  const fake = makeLodgingFakeDb({
    lodging: {
      "uid-guest": {
        status: LodgingStatus.NeedLodging,
        updatedAt: fakeFieldValue.serverTimestamp(),
      },
    },
    members: {
      "uid-guest": { role: TripRole.Guest },
      "uid-planner": { role: TripRole.Planner },
    },
    nonAccountMembers: ["nam-riley"],
  });
  vi.mocked(getAdminFirestore).mockReturnValue(
    fake.db as unknown as ReturnType<typeof getAdminFirestore>,
  );
  return fake;
}

describe("getLodgingOverview", () => {
  it("counts account and non-account members for a Planner", async () => {
    useFakeDb();
    const overview = await getLodgingOverview(
      "uid-planner",
      "trip-1",
      "stop-1",
    );
    expect(overview.demand).toEqual({
      haveOwn: 0,
      needLodging: 1,
      noReply: 2,
      sharing: 0,
    });
  });

  it("rejects a Guest", async () => {
    useFakeDb();
    await expect(
      getLodgingOverview("uid-guest", "trip-1", "stop-1"),
    ).rejects.toBeInstanceOf(PlannerOnlyError);
  });
});
