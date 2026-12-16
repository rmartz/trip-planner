import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { TransportationStatus } from "@/lib/types/transportation";
import { ValidationError } from "@/services/errors";

vi.mock("@/services/transport-status", () => ({
  setOwnTransportStatus: vi.fn(),
}));

import { setOwnTransportStatus } from "@/services/transport-status";
import { PUT } from "./route";

function params(direction = "there") {
  return { params: Promise.resolve({ direction, tripId: "trip-1" }) };
}

function makeRequest(uid: string | undefined, body: unknown) {
  return new NextRequest("http://localhost/api/trips/trip-1/transport/there", {
    body: JSON.stringify(body),
    headers: uid !== undefined ? { [X_USER_ID_HEADER]: uid } : {},
    method: "PUT",
  });
}

afterEach(() => {
  vi.resetAllMocks();
});

describe("PUT /api/trips/[tripId]/transport/[direction]", () => {
  it("returns 401 without a user", async () => {
    const response = await PUT(makeRequest(undefined, {}), params());
    expect(response.status).toBe(401);
  });

  it("returns 404 for an unknown direction", async () => {
    const response = await PUT(
      makeRequest("uid-1", { status: TransportationStatus.Driving }),
      params("sideways"),
    );
    expect(response.status).toBe(404);
  });

  it("rejects RidingWith, which only claiming a seat sets", async () => {
    const response = await PUT(
      makeRequest("uid-1", { status: TransportationStatus.RidingWith }),
      params(),
    );
    expect(response.status).toBe(400);
  });

  it("rejects a non-numeric seat count", async () => {
    const response = await PUT(
      makeRequest("uid-1", {
        seatCount: "two",
        status: TransportationStatus.DrivingWithSeats,
      }),
      params(),
    );
    expect(response.status).toBe(400);
  });

  it("saves the status for the direction", async () => {
    await PUT(
      makeRequest("uid-1", {
        routeName: "I-90",
        seatCount: 3,
        status: TransportationStatus.DrivingWithSeats,
      }),
      params("home"),
    );
    expect(setOwnTransportStatus).toHaveBeenCalledWith(
      "uid-1",
      "trip-1",
      "home",
      {
        routeName: "I-90",
        seatCount: 3,
        status: TransportationStatus.DrivingWithSeats,
      },
    );
  });

  it("rejects a route note over 120 characters", async () => {
    const response = await PUT(
      makeRequest("uid-1", {
        routeName: "x".repeat(121),
        status: TransportationStatus.Driving,
      }),
      params(),
    );
    expect(response.status).toBe(400);
  });

  it("returns the service's validation message as a 400", async () => {
    vi.mocked(setOwnTransportStatus).mockRejectedValue(
      new ValidationError("You already have 2 riders in your car"),
    );
    const response = await PUT(
      makeRequest("uid-1", {
        seatCount: 1,
        status: TransportationStatus.DrivingWithSeats,
      }),
      params(),
    );
    expect(await response.json()).toEqual({
      error: "You already have 2 riders in your car",
    });
  });

  it("rethrows unexpected errors", async () => {
    vi.mocked(setOwnTransportStatus).mockRejectedValue(new Error("boom"));
    await expect(
      PUT(
        makeRequest("uid-1", { status: TransportationStatus.Driving }),
        params(),
      ),
    ).rejects.toThrow("boom");
  });
});
