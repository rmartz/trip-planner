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

export async function createSession(idToken: string) {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) throw new Error("Failed to create session");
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
 * Makes the server session belong to the signed-in client user. The session
 * cookie is shared by every tab and browser context on the host, so another one
 * can sign it in as someone else while this tab still shows its own user.
 * Returns true when the session had to change: data loaded under the old one
 * belongs to another user. If the session can't be re-created, signs out
 * completely so the tab isn't left as two users at once.
 */
export async function syncSessionWithUser(user: User): Promise<boolean> {
  if ((await getSessionUid()) === user.uid) return false;
  try {
    await createSession(await user.getIdToken());
  } catch (err) {
    await Promise.allSettled([
      deleteSession(),
      firebaseSignOut(getClientAuth()),
    ]);
    throw err;
  }
  return true;
}
