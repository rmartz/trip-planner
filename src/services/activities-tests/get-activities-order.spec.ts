import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { getActivitiesForTrip } from "../activities";

function makeTimestamp(millis: number) {
  return { toMillis: () => millis };
}

function makeActivityDoc(id: string, createdAt: unknown) {
  return {
    id,
    data: () => ({
      name: `Activity ${id}`,
      estimatedDurationMinutes: 30,
      ...(createdAt !== undefined ? { createdAt } : {}),
    }),
    ref: { parent: { parent: { id: "stop-1" } } },
  };
}

function stubDocs(docs: ReturnType<typeof makeActivityDoc>[]) {
  const get = vi.fn().mockResolvedValue({ docs });
  const where = vi.fn().mockReturnValue({ get });
  const db = { collectionGroup: vi.fn().mockReturnValue({ where }) };
  vi.mocked(getAdminFirestore).mockReturnValue(
    db as unknown as ReturnType<typeof getAdminFirestore>,
  );
}

describe("getActivitiesForTrip ordering", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns activities oldest proposal first", async () => {
    stubDocs([
      makeActivityDoc("act-newest", makeTimestamp(3_000)),
      makeActivityDoc("act-oldest", makeTimestamp(1_000)),
      makeActivityDoc("act-middle", makeTimestamp(2_000)),
    ]);

    const activities = await getActivitiesForTrip("trip-1");

    expect(activities.map(({ activityId }) => activityId)).toEqual([
      "act-oldest",
      "act-middle",
      "act-newest",
    ]);
  });

  it("puts activities without a createdAt timestamp first", async () => {
    stubDocs([
      makeActivityDoc("act-stamped", makeTimestamp(5_000)),
      makeActivityDoc("act-legacy", undefined),
      makeActivityDoc("act-malformed", "2027-01-01"),
    ]);

    const activities = await getActivitiesForTrip("trip-1");

    expect(activities.map(({ activityId }) => activityId)).toEqual([
      "act-legacy",
      "act-malformed",
      "act-stamped",
    ]);
  });
});
