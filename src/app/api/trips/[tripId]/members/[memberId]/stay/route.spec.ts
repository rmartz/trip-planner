import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import {
  ForbiddenError,
  NotFoundError,
  PlannerOnlyError,
} from "@/services/errors";

vi.mock("@/services/member-stay", () => ({ setMemberStay: vi.fn() }));

import { setMemberStay } from "@/services/member-stay";
import { PUT } from "./route";

const PARAMS = { tripId: "trip-1", memberId: "member-1" };

function makeRequest(uid: string | undefined, body: unknown) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (uid !== undefined) headers.set(X_USER_ID_HEADER, uid);
  return new NextRequest(
    "http://localhost/api/trips/trip-1/members/member-1/stay",
    { method: "PUT", headers, body: JSON.stringify(body) },
  );
}

async function put(uid: string | undefined, body: unknown) {
  return PUT(makeRequest(uid, body), { params: Promise.resolve(PARAMS) });
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("PUT /api/trips/[tripId]/members/[memberId]/stay", () => {
  it("returns 401 without a user", async () => {
    const response = await put(undefined, {});
    expect(response.status).toBe(401);
  });

  it("returns 400 when a date is not a string", async () => {
    const response = await put("uid-1", { arrivalDate: 20270611 });
    expect(response.status).toBe(400);
  });

  it("returns 400 when the body is JSON null", async () => {
    const response = await put("uid-1", null);
    expect(response.status).toBe(400);
  });

  it("passes the dates to the service", async () => {
    vi.mocked(setMemberStay).mockResolvedValue(undefined);
    await put("uid-1", {
      arrivalDate: "2027-06-11",
      departureDate: "2027-06-13",
    });
    expect(setMemberStay).toHaveBeenCalledWith("uid-1", "trip-1", "member-1", {
      arrivalDate: "2027-06-11",
      departureDate: "2027-06-13",
    });
  });

  it("returns 200 when the service succeeds", async () => {
    vi.mocked(setMemberStay).mockResolvedValue(undefined);
    const response = await put("uid-1", {});
    expect(response.status).toBe(200);
  });

  it("returns 403 for a PlannerOnlyError", async () => {
    vi.mocked(setMemberStay).mockRejectedValue(new PlannerOnlyError());
    const response = await put("uid-1", {});
    expect(response.status).toBe(403);
  });

  it("returns 403 for a ForbiddenError", async () => {
    vi.mocked(setMemberStay).mockRejectedValue(new ForbiddenError());
    const response = await put("uid-1", {});
    expect(response.status).toBe(403);
  });

  it("returns 404 for a NotFoundError", async () => {
    vi.mocked(setMemberStay).mockRejectedValue(new NotFoundError());
    const response = await put("uid-1", {});
    expect(response.status).toBe(404);
  });

  it("returns 400 with the message for a validation error", async () => {
    vi.mocked(setMemberStay).mockRejectedValue(
      new Error("Dates must fall within the trip"),
    );
    const response = await put("uid-1", { arrivalDate: "2020-01-01" });
    expect(await response.json()).toEqual({
      error: "Dates must fall within the trip",
    });
  });
});
