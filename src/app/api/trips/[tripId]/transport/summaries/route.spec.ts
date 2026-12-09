import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { PlannerOnlyError } from "@/services/errors";

vi.mock("@/services/transportation", () => ({
  getTransportOverview: vi.fn(),
}));

import { getTransportOverview } from "@/services/transportation";
import { GET } from "./route";

const PARAMS = { params: Promise.resolve({ tripId: "trip-1" }) };

function makeRequest(uid: string | undefined) {
  return new NextRequest(
    "http://localhost/api/trips/trip-1/transport/summaries",
    { headers: uid !== undefined ? { [X_USER_ID_HEADER]: uid } : {} },
  );
}

afterEach(() => {
  vi.resetAllMocks();
});

describe("GET /api/trips/[tripId]/transport/summaries", () => {
  it("returns 401 without a user", async () => {
    expect((await GET(makeRequest(undefined), PARAMS)).status).toBe(401);
  });

  it("returns the overview for a Planner", async () => {
    vi.mocked(getTransportOverview).mockResolvedValue({
      directions: [],
      entries: [],
      nonAccountMemberIds: ["na-riley"],
    });
    const response = await GET(makeRequest("uid-p"), PARAMS);
    expect(await response.json()).toEqual({
      directions: [],
      entries: [],
      nonAccountMemberIds: ["na-riley"],
    });
  });

  it("returns 403 for a guest", async () => {
    vi.mocked(getTransportOverview).mockRejectedValue(new PlannerOnlyError());
    expect((await GET(makeRequest("uid-g"), PARAMS)).status).toBe(403);
  });
});
