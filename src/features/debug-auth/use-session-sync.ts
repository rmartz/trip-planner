"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { isAuthPage } from "@/lib/auth/auth-pages";
import { isEligibleTestUid } from "@/lib/debug-auth/test-profiles";
import { getClientAuth } from "@/lib/firebase/client";
import { waitForPendingSession } from "@/services/auth";
import { getSessionUid } from "./session-check";
import {
  isSwitchPending,
  signOutClient,
  waitForPendingSwitch,
} from "./switch-user";

export const SESSION_SYNC_RELOAD_KEY = "session-sync-reloaded";

/**
 * Keeps this tab's Firebase sign-in on the same user as the server session.
 * The session cookie is shared by every tab and browser context on a host,
 * while the sign-in the menu shows is per context, so another context's switch
 * can leave this tab showing one user while the API answers as another.
 *
 * Checks once auth has resolved, on every route change, and whenever the
 * window regains focus or the tab is shown. On a mismatch the tab follows the
 * session: the last user picked anywhere on the host wins, as it already does
 * between tabs of one browser, and that includes signing out. A uid that isn't
 * a test user can't be followed, so then it signs out too, or stays signed
 * out if it already is. Following only ever
 * changes this tab's client sign-in, never the shared session. A session that
 * couldn't be checked changes nothing.
 * It switches at most once in a row, so a session that never settles can't
 * loop.
 */
export function useSessionSync(
  authResolved: boolean,
  followTo: (uid: string) => Promise<void>,
) {
  const pathname = usePathname();
  const switchedForSyncRef = useRef(false);
  const inFlightRef = useRef<Promise<void>>(undefined);

  // Consume the reload mark once on mount, into a ref: Strict Mode runs this
  // effect twice in development, and the second run finds the key removed.
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_SYNC_RELOAD_KEY) === null) return;
    switchedForSyncRef.current = true;
    sessionStorage.removeItem(SESSION_SYNC_RELOAD_KEY);
  }, []);

  useEffect(() => {
    // Sign-in flows create the session themselves; a check would race them.
    if (!authResolved || isAuthPage(pathname)) return;

    const runSync = async () => {
      let following = false;
      try {
        await Promise.all([waitForPendingSession(), waitForPendingSwitch()]);
        const clientUid = getClientAuth().currentUser?.uid;
        const sessionUid = await getSessionUid();
        // A switch that started while the session was being read makes the
        // answer stale; that switch settles the tab itself.
        if (
          isSwitchPending() ||
          getClientAuth().currentUser?.uid !== clientUid
        ) {
          return;
        }
        // Spend the once-in-a-row mark only on a check that compared the two.
        const afterSwitch = switchedForSyncRef.current;
        switchedForSyncRef.current = false;
        if (sessionUid === clientUid) return;
        const followable =
          sessionUid !== undefined && isEligibleTestUid(sessionUid);
        // A signed-out tab can't follow a user who isn't a test user, and
        // signing it out again would change nothing.
        if (!followable && clientUid === undefined) return;
        if (afterSwitch) {
          console.error("The session still didn't match after a switch.");
          return;
        }
        sessionStorage.setItem(SESSION_SYNC_RELOAD_KEY, "1");
        following = true;
        if (followable) {
          await followTo(sessionUid);
        } else {
          await signOutClient();
          window.location.reload();
        }
      } catch (error) {
        console.error("Failed to sync the session:", error);
        // Reload so the page matches whatever sign-in the failure left. The
        // mark stays set, so the reloaded page won't try to switch again.
        if (following) window.location.reload();
      }
    };
    // Focus and visibility often fire together; the second joins the first.
    const sync = async () => {
      if (inFlightRef.current !== undefined) {
        await inFlightRef.current;
        return;
      }
      inFlightRef.current = runSync();
      try {
        await inFlightRef.current;
      } finally {
        inFlightRef.current = undefined;
      }
    };
    const handleFocus = () => {
      void sync();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void sync();
    };

    void sync();
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [authResolved, pathname, followTo]);
}
