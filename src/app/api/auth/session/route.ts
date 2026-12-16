import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifySessionUid,
} from "@/lib/auth/session-cookie";
import { getAdminAuth } from "@/lib/firebase/admin";

const SESSION_DURATION_MS = 60 * 60 * 24 * 5 * 1000; // 5 days

/**
 * Reports which user the session cookie belongs to (`uid` is omitted when there
 * is no valid session), so a tab can detect that its signed-in user and the
 * server's session have diverged. Answers 503 when the cookie couldn't be
 * checked, so a failed check is never mistaken for a missing session.
 */
export async function GET() {
  const cookieStore = await cookies();
  try {
    const uid = await verifySessionUid(
      cookieStore.get(SESSION_COOKIE_NAME)?.value,
    );
    return NextResponse.json({ uid });
  } catch {
    return NextResponse.json(
      { error: "Session could not be checked" },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
  const body = (await request.json()) as { idToken: unknown };
  if (typeof body.idToken !== "string" || !body.idToken) {
    return NextResponse.json({ error: "idToken is required" }, { status: 400 });
  }
  const sessionCookie = await getAdminAuth().createSessionCookie(body.idToken, {
    expiresIn: SESSION_DURATION_MS,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: SESSION_DURATION_MS / 1000,
    path: "/",
  });

  return NextResponse.json({ status: "ok" });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  return NextResponse.json({ status: "ok" });
}
