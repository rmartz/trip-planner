import {
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  OAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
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

// The session a sign-in flow is creating right now, so a session check can
// wait for it instead of racing it.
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

/** Settles once any session a sign-in flow is creating has been created. */
export async function waitForPendingSession(): Promise<void> {
  await pendingSession?.catch(() => undefined);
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
