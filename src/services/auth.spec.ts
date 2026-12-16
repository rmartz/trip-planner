import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "firebase/auth";

vi.mock("firebase/auth");
vi.mock("@/lib/firebase/client", () => ({ getClientAuth: vi.fn() }));

import { signOut } from "firebase/auth";
import { createSession, syncSessionWithUser } from "./auth";

const fetchMock = vi.fn();

const SIX_MINUTES_MS = 6 * 60 * 1000;

function makeUser(uid: string, signedInAt = new Date()): User {
  return {
    getIdTokenResult: vi.fn().mockResolvedValue({
      authTime: signedInAt.toUTCString(),
      token: `id-token-for-${uid}`,
    }),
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

describe("syncSessionWithUser ends a session the signed-out client left behind", () => {
  it("deletes the session", async () => {
    mockSession("synthetic:morgan");
    await syncSessionWithUser(null);
    expect(sessionWrites("DELETE")).toHaveLength(1);
  });

  it("returns true so the caller drops data loaded as that user", async () => {
    mockSession("synthetic:morgan");
    expect(await syncSessionWithUser(null)).toBe(true);
  });

  it("returns false when there is no session either", async () => {
    mockSession(undefined);
    expect(await syncSessionWithUser(null)).toBe(false);
  });
});

describe("syncSessionWithUser waits for a sign-in that is creating the session", () => {
  it("reads the session only after the sign-in's session is created", async () => {
    let finishSignIn: (response: Response) => void = () => undefined;
    fetchMock.mockImplementation((_url: string, init?: RequestInit) =>
      init?.method === "POST"
        ? new Promise<Response>((resolve) => {
            finishSignIn = resolve;
          })
        : Promise.resolve(jsonResponse({ uid: "synthetic:alex" })),
    );
    const signIn = createSession("id-token-for-synthetic:alex");
    const sync = syncSessionWithUser(makeUser("synthetic:alex"));
    await Promise.resolve();
    const readsBeforeSignIn = fetchMock.mock.calls.length - 1;
    finishSignIn(jsonResponse({}));
    await Promise.all([signIn, sync]);
    expect(readsBeforeSignIn).toBe(0);
  });
});

describe("syncSessionWithUser signs out when the sign-in is too old to re-create a session", () => {
  const signedInAt = new Date(Date.now() - SIX_MINUTES_MS);

  it("does not try to create a session Firebase would refuse", async () => {
    mockSession("synthetic:morgan");
    await syncSessionWithUser(makeUser("synthetic:alex", signedInAt));
    expect(sessionWrites("POST")).toHaveLength(0);
  });

  it("deletes the session", async () => {
    mockSession("synthetic:morgan");
    await syncSessionWithUser(makeUser("synthetic:alex", signedInAt));
    expect(sessionWrites("DELETE")).toHaveLength(1);
  });

  it("signs the client out", async () => {
    mockSession("synthetic:morgan");
    await syncSessionWithUser(makeUser("synthetic:alex", signedInAt));
    expect(vi.mocked(signOut)).toHaveBeenCalledOnce();
  });

  it("returns true so the caller drops data loaded as the other user", async () => {
    mockSession("synthetic:morgan");
    expect(
      await syncSessionWithUser(makeUser("synthetic:alex", signedInAt)),
    ).toBe(true);
  });
});
