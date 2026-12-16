import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/auth");
vi.mock("@/lib/firebase/client", () => ({ getClientAuth: vi.fn() }));

import { createSession, getSessionUid, waitForPendingSession } from "./auth";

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

describe("waitForPendingSession", () => {
  it("settles only after a session being created is created", async () => {
    let finishSignIn: (response: Response) => void = () => undefined;
    fetchMock.mockReturnValue(
      new Promise<Response>((resolve) => {
        finishSignIn = resolve;
      }),
    );
    const signIn = createSession("id-token");
    let settled = false;
    async function waitAndRecord() {
      await waitForPendingSession();
      settled = true;
    }
    const wait = waitAndRecord();
    await Promise.resolve();
    const settledBeforeSignIn = settled;
    finishSignIn(jsonResponse({}));
    await Promise.all([signIn, wait]);
    expect(settledBeforeSignIn).toBe(false);
  });

  it("settles even when that session fails to be created", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, false));
    const signIn = expect(createSession("id-token")).rejects.toThrow();
    await expect(waitForPendingSession()).resolves.toBeUndefined();
    await signIn;
  });

  it("settles at once when no session is being created", async () => {
    await expect(waitForPendingSession()).resolves.toBeUndefined();
  });
});
