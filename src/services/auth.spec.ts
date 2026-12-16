import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "firebase/auth";

vi.mock("firebase/auth");
vi.mock("@/lib/firebase/client", () => ({ getClientAuth: vi.fn() }));

import { signOut } from "firebase/auth";
import { syncSessionWithUser } from "./auth";

const fetchMock = vi.fn();

function makeUser(uid: string): User {
  return {
    getIdToken: vi.fn().mockResolvedValue(`id-token-for-${uid}`),
    uid,
  } as unknown as User;
}

function jsonResponse(body: unknown, ok = true): Response {
  return { json: () => Promise.resolve(body), ok } as unknown as Response;
}

function mockSession(sessionUid: string | undefined, createOk = true) {
  fetchMock.mockImplementation((_url: string, init?: RequestInit) =>
    Promise.resolve(
      init?.method === undefined
        ? jsonResponse({ uid: sessionUid })
        : jsonResponse({}, init.method === "DELETE" || createOk),
    ),
  );
}

function sessionWrites(method: string): unknown[][] {
  return fetchMock.mock.calls.filter(
    ([, init]) => (init as RequestInit | undefined)?.method === method,
  );
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("syncSessionWithUser leaves a matching session alone", () => {
  it("returns false when the session already belongs to the user", async () => {
    mockSession("synthetic:alex");
    expect(await syncSessionWithUser(makeUser("synthetic:alex"))).toBe(false);
  });

  it("does not re-create a matching session", async () => {
    mockSession("synthetic:alex");
    await syncSessionWithUser(makeUser("synthetic:alex"));
    expect(sessionWrites("POST")).toHaveLength(0);
  });
});

describe("syncSessionWithUser re-creates a session that belongs to someone else", () => {
  it("posts the signed-in user's ID token", async () => {
    mockSession("synthetic:morgan");
    await syncSessionWithUser(makeUser("synthetic:alex"));
    expect(sessionWrites("POST")[0]?.[1]).toMatchObject({
      body: JSON.stringify({ idToken: "id-token-for-synthetic:alex" }),
    });
  });

  it("returns true so the caller drops data loaded as the other user", async () => {
    mockSession("synthetic:morgan");
    expect(await syncSessionWithUser(makeUser("synthetic:alex"))).toBe(true);
  });

  it("re-creates a missing session", async () => {
    mockSession(undefined);
    expect(await syncSessionWithUser(makeUser("synthetic:alex"))).toBe(true);
  });
});

describe("syncSessionWithUser signs out when the session can't be re-created", () => {
  it("rejects", async () => {
    mockSession("synthetic:morgan", false);
    await expect(
      syncSessionWithUser(makeUser("synthetic:alex")),
    ).rejects.toThrow();
  });

  it("deletes the session", async () => {
    mockSession("synthetic:morgan", false);
    await syncSessionWithUser(makeUser("synthetic:alex")).catch(
      () => undefined,
    );
    expect(sessionWrites("DELETE")).toHaveLength(1);
  });

  it("signs the client out", async () => {
    mockSession("synthetic:morgan", false);
    await syncSessionWithUser(makeUser("synthetic:alex")).catch(
      () => undefined,
    );
    expect(vi.mocked(signOut)).toHaveBeenCalledOnce();
  });
});
