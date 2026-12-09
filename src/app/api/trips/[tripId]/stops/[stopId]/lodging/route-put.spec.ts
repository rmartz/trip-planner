import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { LodgingStatus } from "@/lib/types/lodging";
import { NotFoundError, ValidationError } from "@/services/errors";

vi.mock("@/services/lodging", () => ({ getLodgingForStop: vi.fn() }));
vi.mock("@/services/lodging-status", async (importActual) => ({
  ...(await importActual<typeof import("@/services/lodging-status")>()),
  setOwnLodgingStatus: vi.fn(),
}));

import { setOwnLodgingStatus } from "@/services/lodging-status";
import { PUT } from "./route";

const PARAMS = {
  params: Promise.resolve({ tripId: "trip-1", stopId: "stop-1" }),
};

function makeRequest(uid: string | undefined, body: unknown) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (uid !== undefined) headers.set(X_USER_ID_HEADER, uid);
  return new NextRequest(
    "http://localhost/api/trips/trip-1/stops/stop-1/lodging",
    { body: JSON.stringify(body), headers, method: "PUT" },
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("PUT /api/trips/[tripId]/stops/[stopId]/lodging", () => {
  it("returns 401 without a uid", async () => {
    const response = await PUT(
      makeRequest(undefined, { status: LodgingStatus.NeedLodging }),
      PARAMS,
    );
    expect(response.status).toBe(401);
  });

  it("rejects SharingWith, which only comes from accepting an offer", async () => {
    const response = await PUT(
      makeRequest("uid-1", { status: LodgingStatus.SharingWith }),
      PARAMS,
    );
    expect(response.status).toBe(400);
  });

  it("rejects a non-numeric guest count", async () => {
    const response = await PUT(
      makeRequest("uid-1", {
        guestCount: "2",
        status: LodgingStatus.SecuredCapacity,
      }),
      PARAMS,
    );
    expect(response.status).toBe(400);
  });

  it("sets the requester's own status", async () => {
    await PUT(
      makeRequest("uid-1", {
        guestCount: 2,
        status: LodgingStatus.SecuredCapacity,
      }),
      PARAMS,
    );
    expect(vi.mocked(setOwnLodgingStatus)).toHaveBeenCalledWith(
      "uid-1",
      "trip-1",
      "stop-1",
      { guestCount: 2, status: LodgingStatus.SecuredCapacity },
    );
  });

  it("returns 404 when the service cannot find the trip or stop", async () => {
    vi.mocked(setOwnLodgingStatus).mockRejectedValue(
      new NotFoundError("Stop not found"),
    );
    const response = await PUT(
      makeRequest("uid-1", { status: LodgingStatus.NeedLodging }),
      PARAMS,
    );
    expect(response.status).toBe(404);
  });

  it("returns the service's validation message as a 400", async () => {
    vi.mocked(setOwnLodgingStatus).mockRejectedValue(
      new ValidationError("You already have 2 guests sharing with you"),
    );
    const response = await PUT(
      makeRequest("uid-1", {
        guestCount: 1,
        status: LodgingStatus.SecuredCapacity,
      }),
      PARAMS,
    );
    const data = (await response.json()) as { error: string };
    expect(data.error).toBe("You already have 2 guests sharing with you");
  });

  it("rethrows unexpected errors instead of reporting them as a 400", async () => {
    vi.mocked(setOwnLodgingStatus).mockRejectedValue(new Error("boom"));
    await expect(
      PUT(makeRequest("uid-1", { status: LodgingStatus.NeedLodging }), PARAMS),
    ).rejects.toThrow("boom");
  });
});
