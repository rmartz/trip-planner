import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { NotFoundError } from "@/services/errors";

vi.mock("@/services/transportation", () => ({
  getTransportForMember: vi.fn(),
}));

import { getTransportForMember } from "@/services/transportation";
import { GET } from "./route";

const PARAMS = { params: Promise.resolve({ tripId: "trip-1" }) };

function makeRequest(uid: string | undefined) {
  return new NextRequest("http://localhost/api/trips/trip-1/transport", {
    headers: uid !== undefined ? { [X_USER_ID_HEADER]: uid } : {},
  });
}

afterEach(() => {
  vi.resetAllMocks();
});

describe("GET /api/trips/[tripId]/transport", () => {
  it("returns 401 without a user", async () => {
    expect((await GET(makeRequest(undefined), PARAMS)).status).toBe(401);
  });

  it("returns the member's transport", async () => {
    vi.mocked(getTransportForMember).mockResolvedValue({
      entries: [],
      seatsLeftByEntryId: { "uid-d_there": 2 },
    });
    const response = await GET(makeRequest("uid-1"), PARAMS);
    expect(await response.json()).toEqual({
      entries: [],
      seatsLeftByEntryId: { "uid-d_there": 2 },
    });
  });

  it("returns 404 for someone not on the trip", async () => {
    vi.mocked(getTransportForMember).mockRejectedValue(
      new NotFoundError("Trip not found"),
    );
    expect((await GET(makeRequest("uid-x"), PARAMS)).status).toBe(404);
  });
});
