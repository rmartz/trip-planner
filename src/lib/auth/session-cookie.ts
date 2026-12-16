import { getAdminAuth } from "@/lib/firebase/admin";

/** The httpOnly cookie that carries the server-side session. */
export const SESSION_COOKIE_NAME = "session";

/**
 * Resolves a session cookie to the uid it was issued for, or undefined when
 * the cookie is absent, invalid, expired or revoked.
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
  } catch {
    return undefined;
  }
}
