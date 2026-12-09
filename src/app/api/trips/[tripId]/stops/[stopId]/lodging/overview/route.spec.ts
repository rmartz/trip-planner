import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { LodgingStatus } from "@/lib/types/lodging";
import { PlannerOnlyError } from "@/services/errors";

vi.mock("@/services/lodging-overview", () => ({ getLodgingOverview: vi.fn() }));

import { getLodgingOverview } from "@/services/lodging-overview";
import { GET } from "./route";

const PARAMS = {
  params: Promise.resolve({ tripId: "trip-1", stopId: "stop-1" }),
};

function makeRequest(uid: string | undefined) {
  const headers = new Headers();
  if (uid !== undefined) headers.set(X_USER_ID_HEADER, uid);
  return new NextRequest(
    "http://localhost/api/trips/trip-1/stops/stop-1/lodging/overview",
    { headers },
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/trips/[tripId]/stops/[stopId]/lodging/overview", () => {
  it("returns 401 without a uid", async () => {
    const response = await GET(makeRequest(undefined), PARAMS);
    expect(response.status).toBe(401);
  });

  it("returns 403 for a non-Planner", async () => {
    vi.mocked(getLodgingOverview).mockRejectedValue(new PlannerOnlyError());
    const response = await GET(makeRequest("uid-guest"), PARAMS);
    expect(response.status).toBe(403);
  });

  it("serializes record timestamps as ISO strings", async () => {
    vi.mocked(getLodgingOverview).mockResolvedValue({
      demand: { haveOwn: 0, needLodging: 1, noReply: 0, sharing: 0 },
      gapCount: 1,
      hosts: [],
      records: [
        {
          status: LodgingStatus.NeedLodging,
          stopId: "stop-1",
          uid: "uid-guest",
          updatedAt: new Date("2027-01-02T03:04:05.000Z"),
        },
      ],
    });
    const response = await GET(makeRequest("uid-planner"), PARAMS);
    const data = (await response.json()) as {
      records: { updatedAt: string }[];
    };
    expect(data.records[0]?.updatedAt).toBe("2027-01-02T03:04:05.000Z");
  });
});
