"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuthContext } from "@/components/auth/AuthProvider";
import { TEST_PROFILES } from "@/lib/debug-auth/test-profiles";
import { DebugUserMenuView } from "./DebugUserMenuView";
import {
  followSessionUser,
  isSwitchPending,
  reloadAsNewUser,
  signInAsTestUser,
} from "./switch-user";
import { useSessionSync } from "./use-session-sync";

const SWITCH_CHANNEL = "debug-user-switch";

export function DebugUserMenu() {
  const { user, loading } = useAuthContext();
  const [pendingUid, setPendingUid] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();

  const channelRef = useRef<BroadcastChannel>(undefined);

  // Other tabs on this host share the sign-in, and the browser's back/forward
  // cache can revive a page from before the switch. Reload both, so neither
  // keeps showing the previous user's data.
  useEffect(() => {
    const channel = new BroadcastChannel(SWITCH_CHANNEL);
    channel.onmessage = reloadAsNewUser;
    channelRef.current = channel;
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      channel.close();
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  // Posting from the listening channel skips this tab, which reloads itself.
  const announceSwitch = useCallback((uid: string) => {
    channelRef.current?.postMessage(uid);
    reloadAsNewUser();
  }, []);

  const switchTo = useCallback(
    async (uid: string) => {
      await signInAsTestUser(uid);
      announceSwitch(uid);
    },
    [announceSwitch],
  );

  // Another browser context on this host can switch the shared session. The
  // tab follows it without writing it, so a newer pick elsewhere stands.
  const followTo = useCallback(
    async (uid: string) => {
      await followSessionUser(uid);
      announceSwitch(uid);
    },
    [announceSwitch],
  );
  useSessionSync(!loading, followTo);

  async function handleSelect(uid: string) {
    // A switch already under way (a pick, or following the session) reloads
    // the tab; a second one would race it for the session.
    if (isSwitchPending()) return;
    setError(undefined);
    setPendingUid(uid);
    try {
      await switchTo(uid);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setPendingUid(undefined);
    }
  }

  return (
    <DebugUserMenuView
      profiles={TEST_PROFILES}
      currentUser={user ?? undefined}
      loading={loading && user === null}
      pendingUid={pendingUid}
      error={error}
      onSelect={(uid) => void handleSelect(uid)}
    />
  );
}
