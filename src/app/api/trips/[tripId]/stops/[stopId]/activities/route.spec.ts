import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { TripRole } from "@/lib/types/trip";

vi.mock("@/services/activities", () => ({
  createActivityProposal: vi.fn(),
}));
vi.mock("@/services/trips", () => ({
  getTripMemberRole: vi.fn(),
}));

import { createActivityProposal } from "@/services/activities";
import { NotFoundError } from "@/services/errors";
import { getTripMemberRole } from "@/services/trips";
import { POST } from "./route";

afterEach(() => {
  vi.clearAllMocks();
});

function makePostRequest(uid: string | undefined, body: unknown) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (uid !== undefined) {
    headers.set(X_USER_ID_HEADER, uid);
  }
  return new NextRequest(
    "http://localhost/api/trips/trip-1/stops/stop-4/activities",
    {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    },
  );
}

function makeProposalBody(overrides: Record<string, unknown> = {}) {
  return {
    name: "  Brewery crawl  ",
    estimatedDurationMinutes: 150,
    ...overrides,
  };
}

const postContext = {
  params: Promise.resolve({ tripId: "trip-1", stopId: "stop-4" }),
};

describe("POST /api/trips/[tripId]/stops/[stopId]/activities", () => {
  it("returns 401 when x-user-id header is absent", async () => {
    const response = await POST(
      makePostRequest(undefined, makeProposalBody()),
      postContext,
    );
    expect(response.status).toBe(401);
  });

  it("returns 400 for a body that is not JSON", async () => {
    const response = await POST(
      makePostRequest("uid-member", "{not json"),
      postContext,
    );
    expect(response.status).toBe(400);
  });

  it("returns 400 for an invalid proposal", async () => {
    const response = await POST(
      makePostRequest(
        "uid-member",
        makeProposalBody({ estimatedDurationMinutes: -10 }),
      ),
      postContext,
    );
    expect(response.status).toBe(400);
  });

  it("does not create anything for an invalid proposal", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Guest);

    await POST(
      makePostRequest("uid-member", makeProposalBody({ name: "" })),
      postContext,
    );
    expect(createActivityProposal).not.toHaveBeenCalled();
  });

  it("returns 403 for non-members", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(undefined);

    const response = await POST(
      makePostRequest("uid-stranger", makeProposalBody()),
      postContext,
    );
    expect(response.status).toBe(403);
  });

  it("creates the parsed proposal on the path's stop for a Guest", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Guest);
    vi.mocked(createActivityProposal).mockResolvedValue("act-new");

    await POST(makePostRequest("uid-guest", makeProposalBody()), postContext);

    expect(createActivityProposal).toHaveBeenCalledWith(
      "uid-guest",
      "trip-1",
      "stop-4",
      { name: "Brewery crawl", estimatedDurationMinutes: 150 },
    );
  });

  it("returns 201 with the new activity id", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Guest);
    vi.mocked(createActivityProposal).mockResolvedValue("act-new");

    const response = await POST(
      makePostRequest("uid-guest", makeProposalBody()),
      postContext,
    );

    expect([response.status, await response.json()]).toEqual([
      201,
      { activityId: "act-new" },
    ]);
  });

  it("returns 404 when the stop does not exist", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Planner);
    vi.mocked(createActivityProposal).mockRejectedValueOnce(
      new NotFoundError("Stop stop-4 not found"),
    );

    const response = await POST(
      makePostRequest("uid-planner", makeProposalBody()),
      postContext,
    );
    expect(response.status).toBe(404);
  });
});
