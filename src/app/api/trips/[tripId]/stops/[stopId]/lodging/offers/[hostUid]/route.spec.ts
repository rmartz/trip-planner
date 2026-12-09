import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { NotFoundError } from "@/services/errors";

vi.mock("@/services/lodging-status", () => ({
  respondToLodgingOffer: vi.fn(),
}));

import { respondToLodgingOffer } from "@/services/lodging-status";
import { POST } from "./route";

const PARAMS = {
  params: Promise.resolve({
    hostUid: "uid-host",
    stopId: "stop-1",
    tripId: "trip-1",
  }),
};

function makeRequest(uid: string | undefined, body: unknown) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (uid !== undefined) headers.set(X_USER_ID_HEADER, uid);
  return new NextRequest(
    "http://localhost/api/trips/trip-1/stops/stop-1/lodging/offers/uid-host",
    { body: JSON.stringify(body), headers, method: "POST" },
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/trips/[tripId]/stops/[stopId]/lodging/offers/[hostUid]", () => {
  it("returns 401 without a uid", async () => {
    const response = await POST(
      makeRequest(undefined, { accept: true }),
      PARAMS,
    );
    expect(response.status).toBe(401);
  });

  it("returns 400 when accept is not a boolean", async () => {
    const response = await POST(
      makeRequest("uid-guest", { accept: "yes" }),
      PARAMS,
    );
    expect(response.status).toBe(400);
  });

  it("passes the response to the service", async () => {
    await POST(makeRequest("uid-guest", { accept: false }), PARAMS);
    expect(vi.mocked(respondToLodgingOffer)).toHaveBeenCalledWith(
      "uid-guest",
      "trip-1",
      "stop-1",
      "uid-host",
      false,
    );
  });

  it("returns 404 when the offer does not exist", async () => {
    vi.mocked(respondToLodgingOffer).mockRejectedValue(
      new NotFoundError("Offer not found"),
    );
    const response = await POST(
      makeRequest("uid-guest", { accept: true }),
      PARAMS,
    );
    expect(response.status).toBe(404);
  });
});
