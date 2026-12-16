import { type NextRequest, NextResponse } from "next/server";
import { getLodgingForStop } from "@/services/lodging";
import { setOwnLodgingStatus } from "@/services/lodging-status";
import {
  SELF_LODGING_STATUSES,
  type SelfLodgingStatus,
} from "@/lib/trips/lodging";
import { NotFoundError, ValidationError } from "@/services/errors";
import { X_USER_ID_HEADER } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ tripId: string; stopId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { tripId, stopId } = await params;
  try {
    const records = await getLodgingForStop(uid, tripId, stopId);

    return NextResponse.json({
      records: records.map((record) => {
        if (record.uid === uid) {
          return record;
        }

        return { ...record, invitedUids: undefined };
      }),
    });
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }

    throw err;
  }
}

function isSelfLodgingStatus(value: unknown): value is SelfLodgingStatus {
  return SELF_LODGING_STATUSES.some((status) => status === value);
}

/** Sets the requester's own lodging status for the stop. */
export async function PUT(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { guestCount?: unknown; status?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (parsed === null || typeof parsed !== "object") {
      return NextResponse.json({ error: "Bad Request" }, { status: 400 });
    }
    body = parsed;
  } catch {
    return NextResponse.json({ error: "Bad Request" }, { status: 400 });
  }

  if (!isSelfLodgingStatus(body.status)) {
    return NextResponse.json(
      { error: `status must be one of ${SELF_LODGING_STATUSES.join(", ")}` },
      { status: 400 },
    );
  }
  if (body.guestCount !== undefined && typeof body.guestCount !== "number") {
    return NextResponse.json(
      { error: "guestCount must be a number" },
      { status: 400 },
    );
  }

  const { tripId, stopId } = await params;
  try {
    await setOwnLodgingStatus(uid, tripId, stopId, {
      status: body.status,
      ...(body.guestCount !== undefined && { guestCount: body.guestCount }),
    });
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
