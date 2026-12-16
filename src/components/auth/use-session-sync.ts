"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { getClientAuth } from "@/lib/firebase/client";
import { syncSessionWithUser } from "@/services/auth";

// Sign-in flows create the session themselves; a resync there would race them.
const AUTH_PAGES = ["/sign-in", "/sign-up", "/forgot-password"];

export const SESSION_SYNC_RELOAD_KEY = "session-sync-reloaded";

/**
 * Keeps the server session on the same user as this tab's Firebase sign-in.
 * Checks once auth has resolved, on every route change, and whenever the window
 * regains focus or the tab is shown, since another tab or browser context can
 * re-sign the shared session cookie at any time. On a mismatch it reloads the
 * page, which is what drops every trace of data loaded as the wrong user. It
 * reloads at most once in a row: if the session still mismatches after that
 * reload, it clears the query cache instead.
 */
export function useSessionSync(authResolved: boolean) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const reloadedForSyncRef = useRef(false);

  useEffect(() => {
    reloadedForSyncRef.current =
      sessionStorage.getItem(SESSION_SYNC_RELOAD_KEY) !== null;
    sessionStorage.removeItem(SESSION_SYNC_RELOAD_KEY);
  }, []);

  useEffect(() => {
    if (!authResolved || AUTH_PAGES.some((p) => pathname.startsWith(p))) {
      return;
    }

    const sync = async () => {
      const afterReload = reloadedForSyncRef.current;
      reloadedForSyncRef.current = false;
      try {
        if (!(await syncSessionWithUser(getClientAuth().currentUser))) return;
        if (afterReload) {
          console.error("The session still didn't match after a reload.");
          queryClient.clear();
          return;
        }
        sessionStorage.setItem(SESSION_SYNC_RELOAD_KEY, "1");
        window.location.reload();
      } catch (error) {
        console.error("Failed to sync the session:", error);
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
  }, [authResolved, pathname, queryClient]);
}
