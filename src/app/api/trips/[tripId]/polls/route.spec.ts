import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { InterestVote } from "@/lib/types/interest-vote";
import { PollBallotType, PollStatus } from "@/lib/types/poll";
import type { PollWithTally } from "@/lib/types/poll";
import { TripRole } from "@/lib/types/trip";

vi.mock("@/services/polls", () => ({
  getPollsWithTally: vi.fn(),
}));
vi.mock("@/services/trips", () => ({
  getTripMemberRole: vi.fn(),
}));

import { getPollsWithTally } from "@/services/polls";
import { getTripMemberRole } from "@/services/trips";
import { GET } from "./route";

afterEach(() => {
  vi.clearAllMocks();
});

function makePollWithTally(): PollWithTally {
  return {
    pollId: "activities-stop-2",
    tripId: "trip-9",
    title: "Activities",
    ballotType: PollBallotType.YesMaybeNo,
    status: PollStatus.Open,
    options: [{ optionId: "act-1", label: "Climbing gym" }],
    createdBy: "uid-creator",
    createdAt: new Date("2027-05-06T07:08:09.000Z"),
    tally: [
      {
        optionId: "act-1",
        counts: { yes: 1, maybe: 0, no: 0 },
        voters: { yes: ["uid-viewer"], maybe: [], no: [] },
        score: 2,
      },
    ],
    viewerVotes: { "act-1": InterestVote.Yes },
  };
}

function makeGetRequest(uid: string | undefined) {
  const headers = new Headers();
  if (uid !== undefined) {
    headers.set(X_USER_ID_HEADER, uid);
  }
  return new NextRequest("http://localhost/api/trips/trip-9/polls", {
    headers,
  });
}

const context = { params: Promise.resolve({ tripId: "trip-9" }) };

describe("GET /api/trips/[tripId]/polls", () => {
  it("returns 401 when x-user-id header is absent", async () => {
    const response = await GET(makeGetRequest(undefined), context);
    expect(response.status).toBe(401);
  });

  it("returns 403 for non-members", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(undefined);

    const response = await GET(makeGetRequest("uid-stranger"), context);
    expect(response.status).toBe(403);
  });

  it("loads the trip's polls for the requesting member", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Guest);
    vi.mocked(getPollsWithTally).mockResolvedValue([]);

    await GET(makeGetRequest("uid-viewer"), context);

    expect(getPollsWithTally).toHaveBeenCalledWith("trip-9", "uid-viewer");
  });

  it("returns the polls with createdAt as an ISO string", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Guest);
    vi.mocked(getPollsWithTally).mockResolvedValue([makePollWithTally()]);

    const response = await GET(makeGetRequest("uid-viewer"), context);

    expect(await response.json()).toEqual({
      polls: [
        { ...makePollWithTally(), createdAt: "2027-05-06T07:08:09.000Z" },
      ],
    });
  });
});
