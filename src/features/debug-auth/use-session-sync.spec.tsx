import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from "vitest";
import { StrictMode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { TEST_CAST } from "@/lib/debug-auth/test-profiles";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));
vi.mock("@/lib/firebase/client", () => ({ getClientAuth: vi.fn() }));
vi.mock("@/services/auth", () => ({
  waitForPendingSession: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("./session-check", () => ({ getSessionUid: vi.fn() }));
vi.mock("./switch-user", () => ({
  isSwitchPending: vi.fn().mockReturnValue(false),
  signOutClient: vi.fn(),
  waitForPendingSwitch: vi.fn().mockResolvedValue(undefined),
}));

import { usePathname } from "next/navigation";
import { getClientAuth } from "@/lib/firebase/client";
import { getSessionUid } from "./session-check";
import { isSwitchPending, signOutClient } from "./switch-user";
import { SESSION_SYNC_RELOAD_KEY, useSessionSync } from "./use-session-sync";

const { alex, morgan } = TEST_CAST;

let followTo: Mock<(uid: string) => Promise<void>>;
let reload: Mock;

function setPathname(pathname: string) {
  vi.mocked(usePathname).mockReturnValue(pathname);
}

function setClientUid(uid: string | undefined) {
  vi.mocked(getClientAuth).mockReturnValue({
    currentUser: uid === undefined ? null : { uid },
  } as unknown as ReturnType<typeof getClientAuth>);
}

// Lets a check get past its first await, so a check that shouldn't run has
// had every chance to.
async function flushChecks() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function renderSync(authResolved = true) {
  return renderHook(() => {
    useSessionSync(authResolved, followTo);
  });
}

beforeEach(() => {
  followTo = vi.fn().mockResolvedValue(undefined);
  reload = vi.fn();
  vi.stubGlobal("location", { reload });
  setPathname("/notifications");
  setClientUid(alex.uid);
  vi.mocked(getSessionUid).mockResolvedValue(alex.uid);
  vi.mocked(isSwitchPending).mockReturnValue(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  sessionStorage.clear();
});

describe("useSessionSync: when it checks", () => {
  it("does not check before auth has resolved", async () => {
    renderSync(false);
    await flushChecks();
    expect(vi.mocked(getSessionUid)).not.toHaveBeenCalled();
  });

  it("checks once auth has resolved", async () => {
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(getSessionUid)).toHaveBeenCalledOnce();
    });
  });

  it("checks again after a client-side route change", async () => {
    const { rerender } = renderSync();
    await waitFor(() => {
      expect(vi.mocked(getSessionUid)).toHaveBeenCalledOnce();
    });
    setPathname("/trips");
    rerender();
    await flushChecks();
    expect(vi.mocked(getSessionUid)).toHaveBeenCalledTimes(2);
  });

  it("checks again when the window regains focus", async () => {
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(getSessionUid)).toHaveBeenCalledOnce();
    });
    window.dispatchEvent(new Event("focus"));
    await flushChecks();
    expect(vi.mocked(getSessionUid)).toHaveBeenCalledTimes(2);
  });

  it("checks again when the tab is shown", async () => {
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(getSessionUid)).toHaveBeenCalledOnce();
    });
    document.dispatchEvent(new Event("visibilitychange"));
    await flushChecks();
    expect(vi.mocked(getSessionUid)).toHaveBeenCalledTimes(2);
  });

  it("runs one check when focus and visibility fire together", async () => {
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(getSessionUid)).toHaveBeenCalledOnce();
    });
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
    await flushChecks();
    expect(vi.mocked(getSessionUid)).toHaveBeenCalledTimes(2);
  });

  it.each(["/sign-in", "/sign-up", "/forgot-password"])(
    "leaves %s to its own sign-in flow",
    async (pathname) => {
      setPathname(pathname);
      renderSync();
      await flushChecks();
      expect(vi.mocked(getSessionUid)).not.toHaveBeenCalled();
    },
  );
});

describe("useSessionSync: when the session and the tab disagree", () => {
  it("does nothing when they match", async () => {
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(getSessionUid)).toHaveBeenCalled();
    });
    expect(followTo).not.toHaveBeenCalled();
  });

  it("switches the tab to the session's user", async () => {
    vi.mocked(getSessionUid).mockResolvedValue(morgan.uid);
    renderSync();
    await waitFor(() => {
      expect(followTo).toHaveBeenCalledWith(morgan.uid);
    });
  });

  it("switches a signed-out tab to the session's user", async () => {
    setClientUid(undefined);
    vi.mocked(getSessionUid).mockResolvedValue(morgan.uid);
    renderSync();
    await waitFor(() => {
      expect(followTo).toHaveBeenCalledWith(morgan.uid);
    });
  });

  it("signs the tab out when the session has ended", async () => {
    vi.mocked(getSessionUid).mockResolvedValue(undefined);
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(signOutClient)).toHaveBeenCalledOnce();
    });
  });

  it("does not sign the tab's own user back in when the session has ended", async () => {
    vi.mocked(getSessionUid).mockResolvedValue(undefined);
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(signOutClient)).toHaveBeenCalled();
    });
    expect(followTo).not.toHaveBeenCalled();
  });

  it("does not switch when the session can't be checked", async () => {
    vi.mocked(getSessionUid).mockRejectedValue(new Error("503"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(console.error)).toHaveBeenCalled();
    });
    expect(followTo).not.toHaveBeenCalled();
  });

  it("does not sign out when the session can't be checked", async () => {
    vi.mocked(getSessionUid).mockRejectedValue(new Error("503"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(console.error)).toHaveBeenCalled();
    });
    expect(vi.mocked(signOutClient)).not.toHaveBeenCalled();
  });

  it("signs out when the session's user isn't a test user", async () => {
    vi.mocked(getSessionUid).mockResolvedValue("real-user-uid");
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(signOutClient)).toHaveBeenCalledOnce();
    });
  });

  it("leaves a signed-out tab alone when the session's user isn't a test user", async () => {
    setClientUid(undefined);
    vi.mocked(getSessionUid).mockResolvedValue("real-user-uid");
    renderSync();
    await flushChecks();
    window.dispatchEvent(new Event("focus"));
    await flushChecks();
    expect(reload).not.toHaveBeenCalled();
  });

  it("reloads after signing out", async () => {
    vi.mocked(getSessionUid).mockResolvedValue("real-user-uid");
    renderSync();
    await waitFor(() => {
      expect(reload).toHaveBeenCalledOnce();
    });
  });

  it("marks the switch so the next page load doesn't loop", async () => {
    vi.mocked(getSessionUid).mockResolvedValue(morgan.uid);
    renderSync();
    await waitFor(() => {
      expect(sessionStorage.getItem(SESSION_SYNC_RELOAD_KEY)).toBe("1");
    });
  });

  it("reloads when following the session fails", async () => {
    vi.mocked(getSessionUid).mockResolvedValue(morgan.uid);
    followTo.mockRejectedValue(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    renderSync();
    await waitFor(() => {
      expect(reload).toHaveBeenCalledOnce();
    });
  });

  it("does not reload when the session can't be checked", async () => {
    vi.mocked(getSessionUid).mockRejectedValue(new Error("503"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    renderSync();
    await flushChecks();
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("useSessionSync: right after its own switch", () => {
  beforeEach(() => {
    sessionStorage.setItem(SESSION_SYNC_RELOAD_KEY, "1");
    vi.mocked(getSessionUid).mockResolvedValue(morgan.uid);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("does not switch again", async () => {
    renderSync();
    await waitFor(() => {
      expect(vi.mocked(console.error)).toHaveBeenCalled();
    });
    expect(followTo).not.toHaveBeenCalled();
  });

  it("does not switch again under Strict Mode's double effects", async () => {
    renderHook(
      () => {
        useSessionSync(true, followTo);
      },
      { wrapper: StrictMode },
    );
    await waitFor(() => {
      expect(vi.mocked(console.error)).toHaveBeenCalled();
    });
    expect(followTo).not.toHaveBeenCalled();
  });

  it("keeps the mark through a check that was cut short", async () => {
    vi.mocked(isSwitchPending).mockReturnValueOnce(true);
    renderSync();
    await flushChecks();
    window.dispatchEvent(new Event("focus"));
    await flushChecks();
    expect(followTo).not.toHaveBeenCalled();
  });

  it("drops the mark on load even when no check runs", () => {
    renderSync(false);
    expect(sessionStorage.getItem(SESSION_SYNC_RELOAD_KEY)).toBeNull();
  });

  it("switches for a later mismatch in the same page", async () => {
    const { rerender } = renderSync();
    await waitFor(() => {
      expect(vi.mocked(console.error)).toHaveBeenCalled();
    });
    setPathname("/trips");
    rerender();
    await waitFor(() => {
      expect(followTo).toHaveBeenCalledWith(morgan.uid);
    });
  });
});

describe("useSessionSync: when a switch overlaps the check", () => {
  it("does not undo a menu switch that starts while the session is read", async () => {
    vi.mocked(getSessionUid).mockImplementation(() => {
      vi.mocked(isSwitchPending).mockReturnValue(true);
      return Promise.resolve(morgan.uid);
    });
    renderSync();
    await flushChecks();
    expect(followTo).not.toHaveBeenCalled();
  });

  it("does not act on a session read before the tab's user changed", async () => {
    vi.mocked(getSessionUid).mockImplementation(() => {
      setClientUid(morgan.uid);
      return Promise.resolve(alex.uid);
    });
    renderSync();
    await flushChecks();
    expect(followTo).not.toHaveBeenCalled();
  });
});
