import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import type { User } from "firebase/auth";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: vi.fn() }));
vi.mock("@/lib/firebase/client", () => ({ getClientAuth: vi.fn() }));
vi.mock("@/services/auth", () => ({ syncSessionWithUser: vi.fn() }));

import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { getClientAuth } from "@/lib/firebase/client";
import { syncSessionWithUser } from "@/services/auth";
import { SESSION_SYNC_RELOAD_KEY, useSessionSync } from "./use-session-sync";

const ALEX = { uid: "synthetic:alex" } as unknown as User;

let reload: Mock;
let clear: Mock;

function setPathname(pathname: string) {
  vi.mocked(usePathname).mockReturnValue(pathname);
}

beforeEach(() => {
  reload = vi.fn();
  clear = vi.fn();
  vi.stubGlobal("location", { reload });
  vi.mocked(useQueryClient).mockReturnValue({
    clear,
  } as unknown as ReturnType<typeof useQueryClient>);
  vi.mocked(getClientAuth).mockReturnValue({
    currentUser: ALEX,
  } as unknown as ReturnType<typeof getClientAuth>);
  vi.mocked(syncSessionWithUser).mockResolvedValue(false);
  setPathname("/notifications");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  sessionStorage.clear();
});

describe("useSessionSync: when it checks", () => {
  it("does not check before auth has resolved", () => {
    renderHook(() => {
      useSessionSync(false);
    });
    expect(vi.mocked(syncSessionWithUser)).not.toHaveBeenCalled();
  });

  it("checks the tab's user once auth has resolved", () => {
    renderHook(() => {
      useSessionSync(true);
    });
    expect(vi.mocked(syncSessionWithUser)).toHaveBeenCalledWith(ALEX);
  });

  it("checks again after a client-side route change", () => {
    const { rerender } = renderHook(() => {
      useSessionSync(true);
    });
    setPathname("/trips");
    rerender();
    expect(vi.mocked(syncSessionWithUser)).toHaveBeenCalledTimes(2);
  });

  it("checks again when the window regains focus", () => {
    renderHook(() => {
      useSessionSync(true);
    });
    window.dispatchEvent(new Event("focus"));
    expect(vi.mocked(syncSessionWithUser)).toHaveBeenCalledTimes(2);
  });

  it("checks again when the tab is shown", () => {
    renderHook(() => {
      useSessionSync(true);
    });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(vi.mocked(syncSessionWithUser)).toHaveBeenCalledTimes(2);
  });

  it.each(["/sign-in", "/sign-up", "/forgot-password"])(
    "leaves %s to its own sign-in flow",
    (pathname) => {
      setPathname(pathname);
      renderHook(() => {
        useSessionSync(true);
      });
      expect(vi.mocked(syncSessionWithUser)).not.toHaveBeenCalled();
    },
  );
});

describe("useSessionSync: on a mismatch", () => {
  it("does not reload when the session matches", async () => {
    renderHook(() => {
      useSessionSync(true);
    });
    await waitFor(() => {
      expect(vi.mocked(syncSessionWithUser)).toHaveBeenCalled();
    });
    expect(reload).not.toHaveBeenCalled();
  });

  it("reloads the page", async () => {
    vi.mocked(syncSessionWithUser).mockResolvedValue(true);
    renderHook(() => {
      useSessionSync(true);
    });
    await waitFor(() => {
      expect(reload).toHaveBeenCalledOnce();
    });
  });

  it("marks the reload so the next page load doesn't loop", async () => {
    vi.mocked(syncSessionWithUser).mockResolvedValue(true);
    renderHook(() => {
      useSessionSync(true);
    });
    await waitFor(() => {
      expect(sessionStorage.getItem(SESSION_SYNC_RELOAD_KEY)).toBe("1");
    });
  });
});

describe("useSessionSync: right after its own reload", () => {
  beforeEach(() => {
    sessionStorage.setItem(SESSION_SYNC_RELOAD_KEY, "1");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("clears the query cache instead of reloading again", async () => {
    vi.mocked(syncSessionWithUser).mockResolvedValue(true);
    renderHook(() => {
      useSessionSync(true);
    });
    await waitFor(() => {
      expect(clear).toHaveBeenCalledOnce();
    });
  });

  it("does not reload again", async () => {
    vi.mocked(syncSessionWithUser).mockResolvedValue(true);
    renderHook(() => {
      useSessionSync(true);
    });
    await waitFor(() => {
      expect(clear).toHaveBeenCalled();
    });
    expect(reload).not.toHaveBeenCalled();
  });

  it("drops the reload mark on load even when no check runs", () => {
    renderHook(() => {
      useSessionSync(false);
    });
    expect(sessionStorage.getItem(SESSION_SYNC_RELOAD_KEY)).toBeNull();
  });

  it("reloads for a later mismatch in the same page", async () => {
    const { rerender } = renderHook(() => {
      useSessionSync(true);
    });
    await waitFor(() => {
      expect(vi.mocked(syncSessionWithUser)).toHaveBeenCalled();
    });
    vi.mocked(syncSessionWithUser).mockResolvedValue(true);
    setPathname("/trips");
    rerender();
    await waitFor(() => {
      expect(reload).toHaveBeenCalledOnce();
    });
  });
});
