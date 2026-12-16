import { type NextRequest, NextResponse } from "next/server";
import {
  getSeatOfferCandidates,
  setSeatOffer,
} from "@/services/transport-offers";
import { NotFoundError, ValidationError } from "@/services/errors";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { isTransportDirection } from "@/lib/firebase/schema/transportation";

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((id) => typeof id === "string");
}

interface RouteContext {
  params: Promise<{ tripId: string; direction: string }>;
}

function errorResponse(err: unknown) {
  if (err instanceof NotFoundError) {
    return NextResponse.json({ error: err.message }, { status: 404 });
  }
  if (err instanceof ValidationError) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
  throw err;
}

/** Members a driver can offer seats to, and whom they've offered them to. */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { tripId, direction } = await params;
  if (!isTransportDirection(direction)) {
    return NextResponse.json({ error: "Unknown direction" }, { status: 404 });
  }
  try {
    return NextResponse.json(
      await getSeatOfferCandidates(uid, tripId, direction),
    );
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * Updates the driver's seat offers: `{ offeredToUids, previousOfferedToUids? }`,
 * the second being the list the picker started from.
 */
export async function PUT(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { tripId, direction } = await params;
  if (!isTransportDirection(direction)) {
    return NextResponse.json({ error: "Unknown direction" }, { status: 404 });
  }

  let body: { offeredToUids?: unknown; previousOfferedToUids?: unknown };
  try {
    const parsed: unknown = await request.json();
    body = parsed !== null && typeof parsed === "object" ? parsed : {};
  } catch {
    return NextResponse.json({ error: "Bad Request" }, { status: 400 });
  }
  const { offeredToUids, previousOfferedToUids } = body;
  if (!isStringArray(offeredToUids)) {
    return NextResponse.json(
      { error: "offeredToUids must be an array of strings" },
      { status: 400 },
    );
  }
  if (
    previousOfferedToUids !== undefined &&
    !isStringArray(previousOfferedToUids)
  ) {
    return NextResponse.json(
      { error: "previousOfferedToUids must be an array of strings" },
      { status: 400 },
    );
  }

  try {
    await setSeatOffer(
      uid,
      tripId,
      direction,
      offeredToUids,
      previousOfferedToUids,
    );
  } catch (err) {
    return errorResponse(err);
  }
  return NextResponse.json({ ok: true });
}
