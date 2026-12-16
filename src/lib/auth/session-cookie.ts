import { getAdminAuth } from "@/lib/firebase/admin";

/** The httpOnly cookie that carries the server-side session. */
export const SESSION_COOKIE_NAME = "session";

// Errors that mean the cookie itself is no good, as opposed to the check
// failing (network, quota, an emulator restart).
const INVALID_SESSION_CODES = new Set([
  "auth/argument-error",
  "auth/session-cookie-expired",
  "auth/session-cookie-revoked",
  "auth/user-disabled",
  "auth/user-not-found",
]);

function isInvalidSessionError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string" &&
    INVALID_SESSION_CODES.has(error.code)
  );
}

/**
 * Resolves a session cookie to the uid it was issued for, or undefined when
 * the cookie is absent, invalid, expired or revoked. Rejects when the cookie
 * couldn't be checked, so a caller can tell "no session" from "unknown".
 */
export async function verifySessionUid(
  sessionCookie: string | undefined,
): Promise<string | undefined> {
  if (!sessionCookie) return undefined;
  try {
    const decoded = await getAdminAuth().verifySessionCookie(
      sessionCookie,
      true,
    );
    return decoded.uid;
  } catch (error) {
    if (isInvalidSessionError(error)) return undefined;
    throw error;
  }
}
