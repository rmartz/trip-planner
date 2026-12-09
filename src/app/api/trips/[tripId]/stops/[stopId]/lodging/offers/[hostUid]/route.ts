import { type NextRequest, NextResponse } from "next/server";
import { respondToLodgingOffer } from "@/services/lodging-status";
import { NotFoundError, ValidationError } from "@/services/errors";
import { X_USER_ID_HEADER } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ tripId: string; stopId: string; hostUid: string }>;
}

/** Accepts (`{ accept: true }`) or declines a host's lodging offer. */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let accept: unknown;
  try {
    const parsed: unknown = await request.json();
    accept =
      parsed !== null && typeof parsed === "object"
        ? (parsed as { accept?: unknown }).accept
        : undefined;
  } catch {
    return NextResponse.json({ error: "Bad Request" }, { status: 400 });
  }
  if (typeof accept !== "boolean") {
    return NextResponse.json(
      { error: "accept must be a boolean" },
      { status: 400 },
    );
  }

  const { tripId, stopId, hostUid } = await params;
  try {
    await respondToLodgingOffer(uid, tripId, stopId, hostUid, accept);
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }

  return NextResponse.json({ ok: true });
}
