import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/auth");
vi.mock("@/lib/firebase/client", () => ({ getClientAuth: vi.fn() }));
vi.mock("@/services/auth");

import {
  signOut as firebaseSignOut,
  signInWithCustomToken,
  type UserCredential,
} from "firebase/auth";
import { createSession, deleteSession } from "@/services/auth";
import {
  isSwitchPending,
  reloadAsNewUser,
  signInAsTestUser,
  waitForPendingSwitch,
} from "./switch-user";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockResolvedValue(Response.json({ customToken: "custom-token" }));
  vi.mocked(signInWithCustomToken).mockResolvedValue({
    user: { getIdToken: () => Promise.resolve("id-token") },
  } as unknown as UserCredential);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("signInAsTestUser", () => {
  it("exchanges the minted token for a session cookie", async () => {
    await signInAsTestUser("synthetic:jordan");
    expect(vi.mocked(signInWithCustomToken).mock.calls[0]?.[1]).toBe(
      "custom-token",
    );
    expect(createSession).toHaveBeenCalledWith("id-token");
  });

  it("keeps the current sign-in when the endpoint refuses", async () => {
    fetchMock.mockResolvedValue(new Response(undefined, { status: 404 }));
    await expect(signInAsTestUser("synthetic:jordan")).rejects.toThrow("404");
    expect(signInWithCustomToken).not.toHaveBeenCalled();
  });

  it("signs out of both Firebase and the server when the session fails", async () => {
    vi.mocked(createSession).mockRejectedValue(new Error("no session"));
    await expect(signInAsTestUser("synthetic:jordan")).rejects.toThrow(
      "no session",
    );
    expect(deleteSession).toHaveBeenCalledOnce();
    expect(firebaseSignOut).toHaveBeenCalledOnce();
  });
});

describe("reloadAsNewUser", () => {
  function stubLocation(pathname: string, search = "") {
    const location = { pathname, search, reload: vi.fn(), replace: vi.fn() };
    vi.stubGlobal("location", location);
    return location;
  }

  it("reloads the current page", () => {
    const location = stubLocation("/trips/trip-1");
    reloadAsNewUser();
    expect(location.reload).toHaveBeenCalledOnce();
  });

  it("continues from the sign-in page to the requested page", () => {
    const location = stubLocation("/sign-in", "?next=%2Ftrips%2Ftrip-1");
    reloadAsNewUser();
    expect(location.replace).toHaveBeenCalledWith("/trips/trip-1");
  });
});

describe("pending switch", () => {
  it("is pending while a switch is signing in", async () => {
    let finishSession: () => void = () => undefined;
    vi.mocked(createSession).mockReturnValue(
      new Promise<void>((resolve) => {
        finishSession = resolve;
      }),
    );
    const switching = signInAsTestUser("synthetic:jordan");
    await vi.waitFor(() => {
      expect(createSession).toHaveBeenCalled();
    });
    const pendingMidSwitch = isSwitchPending();
    finishSession();
    await switching;
    expect(pendingMidSwitch).toBe(true);
  });

  it("is no longer pending once the switch has finished", async () => {
    await signInAsTestUser("synthetic:jordan");
    expect(isSwitchPending()).toBe(false);
  });

  it("is no longer pending once a switch has failed", async () => {
    fetchMock.mockResolvedValue(new Response(undefined, { status: 404 }));
    await signInAsTestUser("synthetic:jordan").catch(() => undefined);
    expect(isSwitchPending()).toBe(false);
  });

  it("lets a check wait for the switch to finish", async () => {
    let finishSession: () => void = () => undefined;
    vi.mocked(createSession).mockReturnValue(
      new Promise<void>((resolve) => {
        finishSession = resolve;
      }),
    );
    const switching = signInAsTestUser("synthetic:jordan");
    let waited = false;
    async function waitAndRecord() {
      await waitForPendingSwitch();
      waited = true;
    }
    const waiting = waitAndRecord();
    await Promise.resolve();
    const waitedBeforeSwitch = waited;
    finishSession();
    await Promise.all([switching, waiting]);
    expect(waitedBeforeSwitch).toBe(false);
  });
});
