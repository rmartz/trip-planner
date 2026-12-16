import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { LodgingStatus } from "@/lib/types/lodging";
import { NotFoundError, ValidationError } from "@/services/errors";

vi.mock("@/services/lodging", () => ({
  getLodgingForStop: vi.fn(),
}));
vi.mock("@/services/lodging-status", async (importActual) => ({
  ...(await importActual<typeof import("@/services/lodging-status")>()),
  setOwnLodgingStatus: vi.fn(),
}));

import { getLodgingForStop } from "@/services/lodging";
import { setOwnLodgingStatus } from "@/services/lodging-status";
import { GET, PUT } from "./route";

function makeParams(tripId: string, stopId: string) {
  return { params: Promise.resolve({ tripId, stopId }) };
}

function makeRequest(uid: string | undefined) {
  const headers = new Headers();
  if (uid !== undefined) {
    headers.set(X_USER_ID_HEADER, uid);
  }

  return new NextRequest(
    "http://localhost/api/trips/trip-1/stops/stop-1/lodging",
    { headers },
  );
}

function makePutRequest(uid: string | undefined, body: unknown) {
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

describe("GET /api/trips/[tripId]/stops/[stopId]/lodging", () => {
  it("returns 401 when uid header is absent", async () => {
    const response = await GET(
      makeRequest(undefined),
      makeParams("trip-1", "stop-1"),
    );

    expect(response.status).toBe(401);
  });

  it("passes uid through to the lodging service, redacts foreign invitedUids, and serializes dates", async () => {
    vi.mocked(getLodgingForStop).mockResolvedValue([
      {
        uid: "uid-guest",
        stopId: "stop-1",
        status: LodgingStatus.NeedLodging,
        updatedAt: new Date("2025-06-03T00:00:00.000Z"),
      },
      {
        uid: "uid-host",
        stopId: "stop-1",
        status: LodgingStatus.SecuredCapacity,
        updatedAt: new Date("2025-06-03T00:00:00.000Z"),
        invitedUids: ["uid-guest"],
      },
    ]);

    const response = await GET(
      makeRequest("uid-guest"),
      makeParams("trip-1", "stop-1"),
    );
    const body = (await response.json()) as {
      records: Record<string, unknown>[];
    };

    expect(response.status).toBe(200);
    expect(getLodgingForStop).toHaveBeenCalledWith(
      "uid-guest",
      "trip-1",
      "stop-1",
    );
    expect(body.records[0]?.["updatedAt"]).toBe("2025-06-03T00:00:00.000Z");
    expect(body.records[1]?.["invitedUids"]).toBeUndefined();
  });

  it("returns 404 when the requester is not a trip member", async () => {
    vi.mocked(getLodgingForStop).mockRejectedValue(
      new NotFoundError("Trip not found"),
    );

    const response = await GET(
      makeRequest("uid-guest"),
      makeParams("trip-1", "stop-1"),
    );

    expect(response.status).toBe(404);
  });
});

describe("PUT /api/trips/[tripId]/stops/[stopId]/lodging", () => {
  const params = makeParams("trip-1", "stop-1");

  it("returns 401 without a uid", async () => {
    const response = await PUT(
      makePutRequest(undefined, { status: LodgingStatus.NeedLodging }),
      params,
    );
    expect(response.status).toBe(401);
  });

  it("rejects SharingWith, which only comes from accepting an offer", async () => {
    const response = await PUT(
      makePutRequest("uid-1", { status: LodgingStatus.SharingWith }),
      params,
    );
    expect(response.status).toBe(400);
  });

  it("rejects a non-numeric guest count", async () => {
    const response = await PUT(
      makePutRequest("uid-1", {
        guestCount: "2",
        status: LodgingStatus.SecuredCapacity,
      }),
      params,
    );
    expect(response.status).toBe(400);
  });

  it("sets the requester's own status", async () => {
    await PUT(
      makePutRequest("uid-1", {
        guestCount: 2,
        status: LodgingStatus.SecuredCapacity,
      }),
      params,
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
      makePutRequest("uid-1", { status: LodgingStatus.NeedLodging }),
      params,
    );
    expect(response.status).toBe(404);
  });

  it("returns the service's validation message as a 400", async () => {
    vi.mocked(setOwnLodgingStatus).mockRejectedValue(
      new ValidationError("You already have 2 guests sharing with you"),
    );
    const response = await PUT(
      makePutRequest("uid-1", {
        guestCount: 1,
        status: LodgingStatus.SecuredCapacity,
      }),
      params,
    );
    const data = (await response.json()) as { error: string };
    expect(data.error).toBe("You already have 2 guests sharing with you");
  });

  it("rethrows unexpected errors instead of reporting them as a 400", async () => {
    vi.mocked(setOwnLodgingStatus).mockRejectedValue(new Error("boom"));
    await expect(
      PUT(
        makePutRequest("uid-1", { status: LodgingStatus.NeedLodging }),
        params,
      ),
    ).rejects.toThrow("boom");
  });
});
