import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError } from "@/services/errors";

vi.mock("@/services/activities", () => ({
  ActivityEditForbiddenError: class ActivityEditForbiddenError extends Error {
    constructor() {
      super("Only the proposer or a Planner can edit this activity");
    }
  },
  updateActivityProposal: vi.fn(),
}));
vi.mock("@/services/trips", () => ({
  getTripMemberRole: vi.fn(),
}));

import {
  ActivityEditForbiddenError,
  updateActivityProposal,
} from "@/services/activities";
import { getTripMemberRole } from "@/services/trips";
import { PATCH } from "./route";

afterEach(() => {
  vi.clearAllMocks();
});

function makePatchRequest(uid: string | undefined, body: unknown) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (uid !== undefined) {
    headers.set(X_USER_ID_HEADER, uid);
  }
  return new NextRequest(
    "http://localhost/api/trips/trip-2/stops/stop-6/activities/act-3",
    {
      method: "PATCH",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    },
  );
}

function makeProposalBody(overrides: Record<string, unknown> = {}) {
  return {
    name: "Sunrise paddleboard",
    description: "  Meet at the dock  ",
    estimatedDurationMinutes: 70,
    ...overrides,
  };
}

const context = {
  params: Promise.resolve({
    tripId: "trip-2",
    stopId: "stop-6",
    activityId: "act-3",
  }),
};

describe("PATCH /api/trips/[tripId]/stops/[stopId]/activities/[activityId]", () => {
  it("returns 401 when x-user-id header is absent", async () => {
    const response = await PATCH(
      makePatchRequest(undefined, makeProposalBody()),
      context,
    );
    expect(response.status).toBe(401);
  });

  it("returns 400 for a body that is not JSON", async () => {
    const response = await PATCH(
      makePatchRequest("uid-member", "{oops"),
      context,
    );
    expect(response.status).toBe(400);
  });

  it("returns 400 for an invalid proposal", async () => {
    const response = await PATCH(
      makePatchRequest("uid-member", makeProposalBody({ stopId: "stop-9" })),
      context,
    );
    expect(response.status).toBe(400);
  });

  it("returns 403 for non-members", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(undefined);

    const response = await PATCH(
      makePatchRequest("uid-stranger", makeProposalBody()),
      context,
    );
    expect(response.status).toBe(403);
  });

  it("passes the caller's role and the parsed proposal to the service", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Planner);

    await PATCH(makePatchRequest("uid-planner", makeProposalBody()), context);

    expect(updateActivityProposal).toHaveBeenCalledWith(
      "uid-planner",
      TripRole.Planner,
      "trip-2",
      "stop-6",
      "act-3",
      {
        name: "Sunrise paddleboard",
        description: "Meet at the dock",
        estimatedDurationMinutes: 70,
      },
    );
  });

  it("returns 200 with the activity id", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Guest);

    const response = await PATCH(
      makePatchRequest("uid-proposer", makeProposalBody()),
      context,
    );

    expect([response.status, await response.json()]).toEqual([
      200,
      { activityId: "act-3" },
    ]);
  });

  it("returns 403 when the caller may not edit the activity", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Guest);
    vi.mocked(updateActivityProposal).mockRejectedValueOnce(
      new ActivityEditForbiddenError(),
    );

    const response = await PATCH(
      makePatchRequest("uid-other-guest", makeProposalBody()),
      context,
    );
    expect(response.status).toBe(403);
  });

  it("returns 404 when the activity does not exist", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Planner);
    vi.mocked(updateActivityProposal).mockRejectedValueOnce(
      new NotFoundError("Activity act-3 not found"),
    );

    const response = await PATCH(
      makePatchRequest("uid-planner", makeProposalBody()),
      context,
    );
    expect(response.status).toBe(404);
  });
});
