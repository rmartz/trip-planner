import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSessionUid } from "./session-check";

const fetchMock = vi.fn();

function jsonResponse(body: unknown, ok = true): Response {
  return { json: () => Promise.resolve(body), ok } as unknown as Response;
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("getSessionUid", () => {
  it("returns the uid the session belongs to", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ uid: "synthetic:morgan" }));
    expect(await getSessionUid()).toBe("synthetic:morgan");
  });

  it("returns undefined when there is no session", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));
    expect(await getSessionUid()).toBeUndefined();
  });

  it("rejects when the session can't be read", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, false));
    await expect(getSessionUid()).rejects.toThrow();
  });
});
