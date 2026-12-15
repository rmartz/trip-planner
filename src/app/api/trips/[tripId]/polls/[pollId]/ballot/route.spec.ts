import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { InterestVote } from "@/lib/types/interest-vote";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError } from "@/services/errors";

vi.mock("@/services/polls", () => ({
  castVotes: vi.fn(),
  PollClosedError: class PollClosedError extends Error {
    constructor(pollId: string) {
      super(`Poll ${pollId} is closed`);
    }
  },
  UnknownPollOptionError: class UnknownPollOptionError extends Error {
    constructor(optionId: string) {
      super(`Option ${optionId} is not on this poll`);
    }
  },
}));
vi.mock("@/services/trips", () => ({
  getTripMemberRole: vi.fn(),
}));

import {
  castVotes,
  PollClosedError,
  UnknownPollOptionError,
} from "@/services/polls";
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
    "http://localhost/api/trips/trip-4/polls/poll-7/ballot",
    {
      method: "PUT",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    },
  );
}

const validBody = { votes: { "opt-a": "maybe", "opt-b": "no" } };
const context = {
  params: Promise.resolve({ tripId: "trip-4", pollId: "poll-7" }),
};

async function putAsMember(body: unknown) {
  vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Guest);
  return PUT(makePutRequest("uid-voter", body), context);
}

describe("PUT /api/trips/[tripId]/polls/[pollId]/ballot", () => {
  it("returns 401 when x-user-id header is absent", async () => {
    const response = await PUT(makePutRequest(undefined, validBody), context);
    expect(response.status).toBe(401);
  });

  it("returns 400 for a body that is not JSON", async () => {
    const response = await putAsMember("{nope");
    expect(response.status).toBe(400);
  });

  it("returns 400 when votes is missing", async () => {
    const response = await putAsMember({});
    expect(response.status).toBe(400);
  });

  it("returns 400 when votes is empty", async () => {
    const response = await putAsMember({ votes: {} });
    expect(response.status).toBe(400);
  });

  it("returns 400 for an unknown vote value", async () => {
    const response = await putAsMember({ votes: { "opt-a": "sure" } });
    expect(response.status).toBe(400);
  });

  it("returns 403 for non-members", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(undefined);

    const response = await PUT(
      makePutRequest("uid-stranger", validBody),
      context,
    );
    expect(response.status).toBe(403);
  });

  it("casts the member's votes on the poll", async () => {
    await putAsMember(validBody);

    expect(castVotes).toHaveBeenCalledWith("uid-voter", "trip-4", "poll-7", {
      "opt-a": InterestVote.Maybe,
      "opt-b": InterestVote.No,
    });
  });

  it("returns 200 with the poll id", async () => {
    const response = await putAsMember(validBody);

    expect([response.status, await response.json()]).toEqual([
      200,
      { pollId: "poll-7" },
    ]);
  });

  it("returns 404 when the poll does not exist", async () => {
    vi.mocked(castVotes).mockRejectedValueOnce(
      new NotFoundError("Poll poll-7 not found"),
    );

    const response = await putAsMember(validBody);
    expect(response.status).toBe(404);
  });

  it("returns 400 for an option that is not on the poll", async () => {
    vi.mocked(castVotes).mockRejectedValueOnce(
      new UnknownPollOptionError("opt-a"),
    );

    const response = await putAsMember(validBody);
    expect(response.status).toBe(400);
  });

  it("returns 409 when the poll is closed", async () => {
    vi.mocked(castVotes).mockRejectedValueOnce(new PollClosedError("poll-7"));

    const response = await putAsMember(validBody);
    expect(response.status).toBe(409);
  });
});
