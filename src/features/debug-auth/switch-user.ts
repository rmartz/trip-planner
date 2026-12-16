import {
  signOut as firebaseSignOut,
  signInWithCustomToken,
} from "firebase/auth";
import { getClientAuth } from "@/lib/firebase/client";
import { getNextPath } from "@/lib/next-path";
import { createSession, deleteSession } from "@/services/auth";
import { DEBUG_USER_MENU_COPY } from "./DebugUserMenuView.copy";

// The switch this tab is making right now. Between the client sign-in and the
// new session cookie the two disagree, so a session check waits for it.
let pendingSwitch: Promise<void> | undefined;

/**
 * Signs in as a test user for real: a custom token, then the session cookie,
 * exactly as an OAuth sign-in does. If the session can't be created, signs out
 * completely so the browser isn't left as two users at once.
 */
export async function signInAsTestUser(uid: string): Promise<void> {
  const switching = switchSignIn(uid);
  pendingSwitch = switching;
  try {
    await switching;
  } finally {
    if (pendingSwitch === switching) pendingSwitch = undefined;
  }
}

/** Whether this tab is in the middle of a switch. */
export function isSwitchPending(): boolean {
  return pendingSwitch !== undefined;
}

/** Settles once any switch this tab is making has finished. */
export async function waitForPendingSwitch(): Promise<void> {
  await pendingSwitch?.catch(() => undefined);
}

async function switchSignIn(uid: string): Promise<void> {
  const response = await fetch("/api/debug/impersonate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ uid }),
  });
  if (!response.ok) {
    throw new Error(DEBUG_USER_MENU_COPY.endpointRefused(response.status));
  }
  const { customToken } = (await response.json()) as { customToken: string };
  const { user } = await signInWithCustomToken(getClientAuth(), customToken);
  try {
    await createSession(await user.getIdToken());
  } catch (err) {
    await signOutCompletely();
    throw err;
  }
}

/** Ends both the session cookie and the client's Firebase sign-in. */
export async function signOutCompletely(): Promise<void> {
  await Promise.allSettled([deleteSession(), firebaseSignOut(getClientAuth())]);
}

/**
 * Loads the current page again as the new user. A full page load is what drops
 * the previous user's React Query cache, router cache and component state. On
 * the sign-in page it continues to the page the visitor was after.
 */
export function reloadAsNewUser(): void {
  const { pathname, search } = window.location;
  if (pathname === "/sign-in") {
    window.location.replace(getNextPath(new URLSearchParams(search)));
  } else {
    window.location.reload();
  }
}
