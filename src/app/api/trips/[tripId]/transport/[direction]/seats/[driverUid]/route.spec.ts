import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { NotFoundError, ValidationError } from "@/services/errors";

vi.mock("@/services/transport-status", () => ({
  respondToSeatOffer: vi.fn(),
}));

import { respondToSeatOffer } from "@/services/transport-status";
import { POST } from "./route";

const PARAMS = {
  params: Promise.resolve({
    direction: "there",
    driverUid: "uid-driver",
    tripId: "trip-1",
  }),
};

function makeRequest(uid: string | undefined, body: unknown) {
  return new NextRequest(
    "http://localhost/api/trips/trip-1/transport/there/seats/uid-driver",
    {
      body: JSON.stringify(body),
      headers: uid !== undefined ? { [X_USER_ID_HEADER]: uid } : {},
      method: "POST",
    },
  );
}

afterEach(() => {
  vi.resetAllMocks();
});

describe("POST /api/trips/[tripId]/transport/[direction]/seats/[driverUid]", () => {
  it("returns 401 without a user", async () => {
    const response = await POST(
      makeRequest(undefined, { accept: true }),
      PARAMS,
    );
    expect(response.status).toBe(401);
  });

  it("returns 400 when accept is not a boolean", async () => {
    const response = await POST(
      makeRequest("uid-r", { accept: "yes" }),
      PARAMS,
    );
    expect(response.status).toBe(400);
  });

  it("claims the seat", async () => {
    await POST(makeRequest("uid-r", { accept: true }), PARAMS);
    expect(respondToSeatOffer).toHaveBeenCalledWith(
      "uid-r",
      "trip-1",
      "there",
      "uid-driver",
      true,
    );
  });

  it("returns 404 when there is no offer", async () => {
    vi.mocked(respondToSeatOffer).mockRejectedValue(
      new NotFoundError("Seat offer not found"),
    );
    const response = await POST(makeRequest("uid-r", { accept: true }), PARAMS);
    expect(response.status).toBe(404);
  });

  it("returns 400 when the car is full", async () => {
    vi.mocked(respondToSeatOffer).mockRejectedValue(
      new ValidationError("This car is full"),
    );
    const response = await POST(makeRequest("uid-r", { accept: true }), PARAMS);
    expect(response.status).toBe(400);
  });
});
