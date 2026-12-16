import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { TEST_CAST } from "@/lib/debug-auth/test-profiles";

const { alex, jordan } = TEST_CAST;

vi.mock("@/components/auth/AuthProvider", () => ({
  useAuthContext: () => ({ user: alex, loading: false }),
}));
vi.mock("./switch-user");
vi.mock("./use-session-sync", () => ({ useSessionSync: vi.fn() }));

import { DebugUserMenu } from "./DebugUserMenu";
import { DEBUG_USER_MENU_COPY } from "./DebugUserMenuView.copy";
import {
  followSessionUser,
  isSwitchPending,
  reloadAsNewUser,
  signInAsTestUser,
} from "./switch-user";
import { useSessionSync } from "./use-session-sync";

const channel: {
  close: () => void;
  onmessage?: () => void;
  postMessage: (message: unknown) => void;
} = { close: vi.fn(), postMessage: vi.fn() };

beforeEach(() => {
  vi.stubGlobal(
    "BroadcastChannel",
    vi.fn(function BroadcastChannel() {
      return channel;
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function switchToJordan() {
  render(<DebugUserMenu />);
  fireEvent.click(screen.getByRole("button"));
  fireEvent.click(
    await screen.findByRole("menuitemradio", {
      name: new RegExp(jordan.displayName),
    }),
  );
}

describe("DebugUserMenu after a switch", () => {
  it("signs in as the picked user and reloads the page", async () => {
    await switchToJordan();
    await waitFor(() => {
      expect(reloadAsNewUser).toHaveBeenCalledOnce();
    });
    expect(signInAsTestUser).toHaveBeenCalledWith(jordan.uid);
  });

  it("tells the other tabs", async () => {
    await switchToJordan();
    await waitFor(() => {
      expect(channel.postMessage).toHaveBeenCalledOnce();
    });
  });
});

describe("DebugUserMenu while a switch is under way", () => {
  it("ignores another pick", async () => {
    vi.mocked(isSwitchPending).mockReturnValueOnce(true);
    await switchToJordan();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(signInAsTestUser).not.toHaveBeenCalled();
  });
});

describe("DebugUserMenu after a failed switch", () => {
  beforeEach(() => {
    vi.mocked(signInAsTestUser).mockRejectedValueOnce(new Error("boom"));
  });

  it("shows the error without reloading", async () => {
    await switchToJordan();
    expect((await screen.findByRole("alert")).textContent).toBe(
      `${DEBUG_USER_MENU_COPY.errorPrefix}boom`,
    );
    expect(reloadAsNewUser).not.toHaveBeenCalled();
  });

  it("lets the user try again", async () => {
    await switchToJordan();
    await screen.findByRole("alert");
    expect(screen.getByRole("button").hasAttribute("disabled")).toBe(false);
  });
});

describe("DebugUserMenu drops the previous user's pages", () => {
  it("reloads when another tab switches user", () => {
    render(<DebugUserMenu />);
    channel.onmessage?.();
    expect(reloadAsNewUser).toHaveBeenCalledOnce();
  });

  it.each([
    [true, 1],
    [false, 0],
  ])("on pageshow with persisted=%s, reloads %i times", (persisted, times) => {
    const reload = vi.spyOn(window.location, "reload").mockReturnValue();
    render(<DebugUserMenu />);
    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));
    expect(reload).toHaveBeenCalledTimes(times);
    reload.mockRestore();
  });
});

describe("DebugUserMenu keeps the tab on the session's user", () => {
  it("starts the session check once auth has resolved", () => {
    render(<DebugUserMenu />);
    expect(vi.mocked(useSessionSync)).toHaveBeenLastCalledWith(
      true,
      expect.any(Function),
    );
  });

  it("follows the session by moving only the client sign-in", async () => {
    render(<DebugUserMenu />);
    const followTo = vi.mocked(useSessionSync).mock.lastCall?.[1];
    await followTo?.(jordan.uid);
    expect(followSessionUser).toHaveBeenCalledWith(jordan.uid);
  });

  it("does not write the session when it follows", async () => {
    render(<DebugUserMenu />);
    const followTo = vi.mocked(useSessionSync).mock.lastCall?.[1];
    await followTo?.(jordan.uid);
    expect(signInAsTestUser).not.toHaveBeenCalled();
  });

  it("reloads the tab after following", async () => {
    render(<DebugUserMenu />);
    const followTo = vi.mocked(useSessionSync).mock.lastCall?.[1];
    await followTo?.(jordan.uid);
    expect(reloadAsNewUser).toHaveBeenCalledOnce();
  });
});
