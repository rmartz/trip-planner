import { afterEach, describe, expect, it, type Mock, vi } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import type { User } from "firebase/auth";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

vi.mock("firebase/auth");
vi.mock("@/lib/firebase/client", () => ({ getClientAuth: vi.fn() }));
vi.mock("@/services/user-profile", () => ({
  getOrCreateUserProfile: vi.fn().mockResolvedValue({ uid: "user-1" }),
}));
vi.mock("@sentry/nextjs", () => ({ setUser: vi.fn() }));
vi.mock("@/services/auth", () => ({
  syncSessionWithUser: vi.fn().mockResolvedValue(false),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: vi.fn().mockReturnValue({ clear: vi.fn() }),
}));

import { onAuthStateChanged } from "firebase/auth";
import { useQueryClient } from "@tanstack/react-query";
import * as Sentry from "@sentry/nextjs";
import { getClientAuth } from "@/lib/firebase/client";
import { syncSessionWithUser } from "@/services/auth";
import { AuthProvider } from "./AuthProvider";

function makeUser(uid: string): User {
  return { uid } as unknown as User;
}

function setupAuthCallback(): { triggerAuth: (user: User | null) => void } {
  let capturedCallback: ((user: User | null) => void) | undefined;
  (onAuthStateChanged as unknown as Mock).mockImplementation(
    (_auth: unknown, cb: (user: User | null) => void) => {
      capturedCallback = cb;
      return () => undefined;
    },
  );
  render(
    <AuthProvider>
      <span />
    </AuthProvider>,
  );
  return {
    triggerAuth: (user) => {
      if (capturedCallback !== undefined) capturedCallback(user);
    },
  };
}

describe("AuthProvider — Sentry user context: attaches uid when user signs in", () => {
  it("calls setUser with uid when a user logs in", () => {
    const { triggerAuth } = setupAuthCallback();
    triggerAuth(makeUser("uid-abc"));
    expect(vi.mocked(Sentry.setUser)).toHaveBeenCalledWith({ id: "uid-abc" });
  });
});

describe("AuthProvider — Sentry user context: clears context on logout", () => {
  it("calls setUser(null) when user signs out", () => {
    const { triggerAuth } = setupAuthCallback();
    triggerAuth(null);
    expect(vi.mocked(Sentry.setUser)).toHaveBeenCalledWith(null);
  });
});

describe("AuthProvider — query cache: clears on sign-out", () => {
  it("calls queryClient.clear() when user signs out", () => {
    const mockClear = vi.fn();
    vi.mocked(useQueryClient).mockReturnValue({
      clear: mockClear,
    } as unknown as ReturnType<typeof useQueryClient>);

    const { triggerAuth } = setupAuthCallback();
    triggerAuth(null);

    expect(mockClear).toHaveBeenCalledOnce();
  });

  it("does not call queryClient.clear() when user signs in", () => {
    const mockClear = vi.fn();
    vi.mocked(useQueryClient).mockReturnValue({
      clear: mockClear,
    } as unknown as ReturnType<typeof useQueryClient>);

    const { triggerAuth } = setupAuthCallback();
    triggerAuth(makeUser("uid-xyz"));

    expect(mockClear).not.toHaveBeenCalled();
  });
});

function mockQueryClear(): Mock {
  const mockClear = vi.fn();
  vi.mocked(useQueryClient).mockReturnValue({
    clear: mockClear,
  } as unknown as ReturnType<typeof useQueryClient>);
  return mockClear;
}

function stubReload(): Mock {
  const reload = vi.fn();
  vi.stubGlobal("location", { reload });
  return reload;
}

describe("AuthProvider — query cache: clears when the user changes", () => {
  it("calls queryClient.clear() when another user replaces the signed-in one", () => {
    const mockClear = mockQueryClear();
    const { triggerAuth } = setupAuthCallback();
    triggerAuth(makeUser("synthetic:alex"));
    triggerAuth(makeUser("synthetic:morgan"));
    expect(mockClear).toHaveBeenCalledOnce();
  });

  it("does not call queryClient.clear() when the same user is reported again", () => {
    const mockClear = mockQueryClear();
    const { triggerAuth } = setupAuthCallback();
    triggerAuth(makeUser("synthetic:alex"));
    triggerAuth(makeUser("synthetic:alex"));
    expect(mockClear).not.toHaveBeenCalled();
  });
});

describe("AuthProvider — session sync: on page load", () => {
  it("checks the session against the user restored on page load", () => {
    const { triggerAuth } = setupAuthCallback();
    const alex = makeUser("synthetic:alex");
    triggerAuth(alex);
    expect(vi.mocked(syncSessionWithUser)).toHaveBeenCalledWith(alex);
  });

  it("leaves later sign-ins to the flow that made them", () => {
    const { triggerAuth } = setupAuthCallback();
    triggerAuth(null);
    triggerAuth(makeUser("synthetic:alex"));
    expect(vi.mocked(syncSessionWithUser)).not.toHaveBeenCalled();
  });

  it("reloads the page when the session belonged to another user", async () => {
    vi.mocked(syncSessionWithUser).mockResolvedValueOnce(true);
    const reload = stubReload();
    const { triggerAuth } = setupAuthCallback();
    triggerAuth(makeUser("synthetic:alex"));
    await waitFor(() => {
      expect(reload).toHaveBeenCalledOnce();
    });
  });

  it("does not reload again when the session still mismatches after a reload", async () => {
    vi.mocked(syncSessionWithUser).mockResolvedValueOnce(true);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    sessionStorage.setItem("session-sync-reloaded", "1");
    const reload = stubReload();
    const { triggerAuth } = setupAuthCallback();
    triggerAuth(makeUser("synthetic:alex"));
    await waitFor(() => {
      expect(vi.mocked(console.error)).toHaveBeenCalled();
    });
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("AuthProvider — session sync: when the tab becomes visible", () => {
  it("checks the session against the signed-in user", () => {
    const alex = makeUser("synthetic:alex");
    vi.mocked(getClientAuth).mockReturnValue({
      currentUser: alex,
    } as unknown as ReturnType<typeof getClientAuth>);
    setupAuthCallback();
    document.dispatchEvent(new Event("visibilitychange"));
    expect(vi.mocked(syncSessionWithUser)).toHaveBeenCalledWith(alex);
  });
});
