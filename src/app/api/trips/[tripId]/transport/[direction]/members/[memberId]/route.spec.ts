import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { PlannerOnlyError } from "@/services/errors";

vi.mock("@/services/transport-status", () => ({
  setMemberSortedOwnTransport: vi.fn(),
}));

import { setMemberSortedOwnTransport } from "@/services/transport-status";
import { PUT } from "./route";

const PARAMS = {
  params: Promise.resolve({
    direction: "there",
    memberId: "na-riley",
    tripId: "trip-1",
  }),
};

function makeRequest(uid: string | undefined, body: unknown) {
  return new NextRequest(
    "http://localhost/api/trips/trip-1/transport/there/members/na-riley",
    {
      body: JSON.stringify(body),
      headers: uid !== undefined ? { [X_USER_ID_HEADER]: uid } : {},
      method: "PUT",
    },
  );
}

afterEach(() => {
  vi.resetAllMocks();
});

describe("PUT /api/trips/[tripId]/transport/[direction]/members/[memberId]", () => {
  it("returns 400 when sorted is not a boolean", async () => {
    const response = await PUT(makeRequest("uid-p", { sorted: 1 }), PARAMS);
    expect(response.status).toBe(400);
  });

  it("marks the member as sorted", async () => {
    await PUT(makeRequest("uid-p", { sorted: true }), PARAMS);
    expect(setMemberSortedOwnTransport).toHaveBeenCalledWith(
      "uid-p",
      "trip-1",
      "there",
      "na-riley",
      true,
    );
  });

  it("returns 403 for a non-Planner", async () => {
    vi.mocked(setMemberSortedOwnTransport).mockRejectedValue(
      new PlannerOnlyError(),
    );
    const response = await PUT(makeRequest("uid-g", { sorted: true }), PARAMS);
    expect(response.status).toBe(403);
  });
});
