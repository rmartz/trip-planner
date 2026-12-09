import { type NextRequest, NextResponse } from "next/server";
import { respondToSeatOffer } from "@/services/transport-status";
import { NotFoundError, ValidationError } from "@/services/errors";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { isTransportDirection } from "@/lib/firebase/schema/transportation";

interface RouteContext {
  params: Promise<{ tripId: string; direction: string; driverUid: string }>;
}

/** Claims (`{ accept: true }`) or gives up a seat in a driver's car. */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { tripId, direction, driverUid } = await params;
  if (!isTransportDirection(direction)) {
    return NextResponse.json({ error: "Unknown direction" }, { status: 404 });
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

  try {
    await respondToSeatOffer(uid, tripId, direction, driverUid, accept);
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
