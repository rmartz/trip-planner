import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { TimeOfDaySlot } from "@/lib/types/activity";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError } from "@/services/errors";

vi.mock("@/services/activities", () => ({
  ActivityPinForbiddenError: class ActivityPinForbiddenError extends Error {
    constructor() {
      super("Only a Planner can pin an activity");
    }
  },
  setActivityPin: vi.fn(),
}));
vi.mock("@/services/trips", () => ({
  getTripMemberRole: vi.fn(),
}));

import {
  ActivityPinForbiddenError,
  setActivityPin,
} from "@/services/activities";
import { getTripMemberRole } from "@/services/trips";
import { PUT } from "./route";

afterEach(() => {
  vi.clearAllMocks();
});

function makePutRequest(uid: string | undefined, body: unknown) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (uid !== undefined) {
    headers.set(X_USER_ID_HEADER, uid);
  }
  return new NextRequest(
    "http://localhost/api/trips/trip-5/stops/stop-1/activities/act-9/pin",
    {
      method: "PUT",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    },
  );
}

const context = {
  params: Promise.resolve({
    tripId: "trip-5",
    stopId: "stop-1",
    activityId: "act-9",
  }),
};

describe("PUT /api/trips/[tripId]/stops/[stopId]/activities/[activityId]/pin", () => {
  it("returns 401 when x-user-id header is absent", async () => {
    const response = await PUT(
      makePutRequest(undefined, { pinned: true }),
      context,
    );
    expect(response.status).toBe(401);
  });

  it("returns 400 for a body that is not JSON", async () => {
    const response = await PUT(makePutRequest("uid-planner", "{oops"), context);
    expect(response.status).toBe(400);
  });

  it("returns 400 for an invalid pin", async () => {
    const response = await PUT(
      makePutRequest("uid-planner", { pinned: "yes" }),
      context,
    );
    expect(response.status).toBe(400);
  });

  it("returns 403 for non-members", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(undefined);

    const response = await PUT(
      makePutRequest("uid-stranger", { pinned: true }),
      context,
    );
    expect(response.status).toBe(403);
  });

  it("passes the caller's role and the parsed pin to the service", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Planner);

    await PUT(
      makePutRequest("uid-planner", {
        pinned: true,
        slot: TimeOfDaySlot.Evening,
      }),
      context,
    );

    expect(setActivityPin).toHaveBeenCalledWith(
      TripRole.Planner,
      "trip-5",
      "stop-1",
      "act-9",
      { pinned: true, slot: TimeOfDaySlot.Evening },
    );
  });

  it("returns 200 with the activity id", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Planner);

    const response = await PUT(
      makePutRequest("uid-planner", { pinned: false }),
      context,
    );

    expect([response.status, await response.json()]).toEqual([
      200,
      { activityId: "act-9" },
    ]);
  });

  it("returns 403 when the service refuses a Guest", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Guest);
    vi.mocked(setActivityPin).mockRejectedValueOnce(
      new ActivityPinForbiddenError(),
    );

    const response = await PUT(
      makePutRequest("uid-guest", { pinned: true }),
      context,
    );
    expect(response.status).toBe(403);
  });

  it("returns 404 when the activity does not exist", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Planner);
    vi.mocked(setActivityPin).mockRejectedValueOnce(
      new NotFoundError("Activity act-9 not found"),
    );

    const response = await PUT(
      makePutRequest("uid-planner", { pinned: true }),
      context,
    );
    expect(response.status).toBe(404);
  });
});
