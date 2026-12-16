import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { ValidationError } from "@/services/errors";

vi.mock("@/services/transport-offers", () => ({
  getSeatOfferCandidates: vi.fn(),
  setSeatOffer: vi.fn(),
}));

import {
  getSeatOfferCandidates,
  setSeatOffer,
} from "@/services/transport-offers";
import { GET, PUT } from "./route";

const PARAMS = {
  params: Promise.resolve({ direction: "home", tripId: "trip-1" }),
};
const URL = "http://localhost/api/trips/trip-1/transport/home/offers";

function makeRequest(uid: string | undefined, body?: unknown) {
  return new NextRequest(URL, {
    headers: uid !== undefined ? { [X_USER_ID_HEADER]: uid } : {},
    ...(body !== undefined && { body: JSON.stringify(body), method: "PUT" }),
  });
}

afterEach(() => {
  vi.resetAllMocks();
});

describe("GET /api/trips/[tripId]/transport/[direction]/offers", () => {
  it("returns 401 without a user", async () => {
    expect((await GET(makeRequest(undefined), PARAMS)).status).toBe(401);
  });

  it("returns the driver's candidates", async () => {
    vi.mocked(getSeatOfferCandidates).mockResolvedValue({
      candidateUids: ["uid-a"],
      offeredToUids: [],
    });
    const response = await GET(makeRequest("uid-d"), PARAMS);
    expect(await response.json()).toEqual({
      candidateUids: ["uid-a"],
      offeredToUids: [],
    });
  });
});

describe("PUT /api/trips/[tripId]/transport/[direction]/offers", () => {
  it("rejects a body without a string array", async () => {
    const response = await PUT(
      makeRequest("uid-d", { offeredToUids: [1] }),
      PARAMS,
    );
    expect(response.status).toBe(400);
  });

  it("saves the offers against the list the picker started from", async () => {
    await PUT(
      makeRequest("uid-d", {
        offeredToUids: ["uid-a"],
        previousOfferedToUids: ["uid-b"],
      }),
      PARAMS,
    );
    expect(setSeatOffer).toHaveBeenCalledWith(
      "uid-d",
      "trip-1",
      "home",
      ["uid-a"],
      ["uid-b"],
    );
  });

  it("rejects a previous list that isn't a string array", async () => {
    const response = await PUT(
      makeRequest("uid-d", {
        offeredToUids: ["uid-a"],
        previousOfferedToUids: "uid-b",
      }),
      PARAMS,
    );
    expect(response.status).toBe(400);
  });

  it("returns the service's validation message as a 400", async () => {
    vi.mocked(setSeatOffer).mockRejectedValue(
      new ValidationError(
        "Seats can only be offered to trip members who need a ride",
      ),
    );
    const response = await PUT(
      makeRequest("uid-d", { offeredToUids: ["uid-a"] }),
      PARAMS,
    );
    expect(response.status).toBe(400);
  });
});
