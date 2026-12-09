import { type NextRequest, NextResponse } from "next/server";
import { setOwnTransportStatus } from "@/services/transport-status";
import { NotFoundError, ValidationError } from "@/services/errors";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { isTransportDirection } from "@/lib/firebase/schema/transportation";
import {
  SELF_TRANSPORT_STATUSES,
  type SelfTransportStatus,
} from "@/lib/trips/transport";

const MAX_ROUTE_NAME_LENGTH = 120;

interface RouteContext {
  params: Promise<{ tripId: string; direction: string }>;
}

interface OwnTransportBody {
  routeName?: unknown;
  seatCount?: unknown;
  status?: unknown;
}

function isSelfTransportStatus(value: unknown): value is SelfTransportStatus {
  return SELF_TRANSPORT_STATUSES.some((status) => status === value);
}

/** Sets the requester's own transport status for one direction. */
export async function PUT(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { tripId, direction } = await params;
  if (!isTransportDirection(direction)) {
    return NextResponse.json({ error: "Unknown direction" }, { status: 404 });
  }

  let body: OwnTransportBody;
  try {
    const parsed: unknown = await request.json();
    if (parsed === null || typeof parsed !== "object") {
      return NextResponse.json({ error: "Bad Request" }, { status: 400 });
    }
    body = parsed;
  } catch {
    return NextResponse.json({ error: "Bad Request" }, { status: 400 });
  }

  if (!isSelfTransportStatus(body.status)) {
    return NextResponse.json(
      { error: `status must be one of ${SELF_TRANSPORT_STATUSES.join(", ")}` },
      { status: 400 },
    );
  }
  if (body.seatCount !== undefined && typeof body.seatCount !== "number") {
    return NextResponse.json(
      { error: "seatCount must be a number" },
      { status: 400 },
    );
  }
  if (
    body.routeName !== undefined &&
    (typeof body.routeName !== "string" ||
      body.routeName.length > MAX_ROUTE_NAME_LENGTH)
  ) {
    return NextResponse.json(
      {
        error: `routeName must be a string of at most ${String(MAX_ROUTE_NAME_LENGTH)} characters`,
      },
      { status: 400 },
    );
  }

  try {
    await setOwnTransportStatus(uid, tripId, direction, {
      status: body.status,
      ...(body.routeName !== undefined && { routeName: body.routeName }),
      ...(body.seatCount !== undefined && { seatCount: body.seatCount }),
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
