import {
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  OAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import type { User } from "firebase/auth";
import { getClientAuth } from "@/lib/firebase/client";

export async function signIn(email: string, password: string) {
  return signInWithEmailAndPassword(getClientAuth(), email, password);
}

export async function signUp(email: string, password: string) {
  return createUserWithEmailAndPassword(getClientAuth(), email, password);
}

export async function sendPasswordReset(email: string) {
  return sendPasswordResetEmail(getClientAuth(), email);
}

export async function signInWithGoogle() {
  const credential = await signInWithPopup(
    getClientAuth(),
    new GoogleAuthProvider(),
  );
  try {
    await createSession(await credential.user.getIdToken());
  } catch (err) {
    await firebaseSignOut(getClientAuth());
    throw err;
  }
}

export async function signInWithApple() {
  const credential = await signInWithPopup(
    getClientAuth(),
    new OAuthProvider("apple.com"),
  );
  try {
    await createSession(await credential.user.getIdToken());
  } catch (err) {
    await firebaseSignOut(getClientAuth());
    throw err;
  }
}

export async function signOut() {
  return firebaseSignOut(getClientAuth());
}

// Firebase refuses to create a session cookie from an ID token whose sign-in is
// older than this.
const SESSION_SIGN_IN_WINDOW_MS = 5 * 60 * 1000;

// The session a sign-in flow is creating right now, so a resync waits for it
// instead of racing it.
let pendingSession: Promise<void> | undefined;

async function postSession(idToken: string): Promise<void> {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) throw new Error("Failed to create session");
}

export async function createSession(idToken: string) {
  const session = postSession(idToken);
  pendingSession = session;
  try {
    await session;
  } finally {
    if (pendingSession === session) pendingSession = undefined;
  }
}

export async function deleteSession() {
  const response = await fetch("/api/auth/session", { method: "DELETE" });
  if (!response.ok) throw new Error("Failed to delete session");
}

/** The uid the server session belongs to, or undefined with no valid session. */
export async function getSessionUid(): Promise<string | undefined> {
  const response = await fetch("/api/auth/session");
  if (!response.ok) throw new Error("Failed to read session");
  const { uid } = (await response.json()) as { uid?: string };
  return uid;
}

/**
 * Makes the server session belong to the client's signed-in user, or ends it
 * when the client is signed out. The session cookie is shared by every tab and
 * browser context on the host, so another one can sign it in as someone else
 * while this tab still shows its own user. Waits for a session a sign-in flow
 * is creating. Returns true when the session had to change: data loaded under
 * the old one belongs to another user. Firebase only creates a session from a
 * recent sign-in, so for an older one, or if the session can't be re-created,
 * it signs out completely so the tab isn't left as two users at once.
 */
export async function syncSessionWithUser(user: User | null): Promise<boolean> {
  await pendingSession?.catch(() => undefined);
  const sessionUid = await getSessionUid();
  if (sessionUid === user?.uid) return false;
  if (user === null) {
    await deleteSession();
    return true;
  }
  const token = await user.getIdTokenResult();
  if (Date.now() - Date.parse(token.authTime) > SESSION_SIGN_IN_WINDOW_MS) {
    await signOutCompletely();
    return true;
  }
  try {
    await createSession(token.token);
  } catch (err) {
    await signOutCompletely();
    throw err;
  }
  return true;
}

async function signOutCompletely(): Promise<void> {
  await Promise.allSettled([deleteSession(), firebaseSignOut(getClientAuth())]);
}
