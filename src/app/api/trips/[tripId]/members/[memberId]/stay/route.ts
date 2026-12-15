import { type NextRequest, NextResponse } from "next/server";
import { setMemberStay } from "@/services/member-stay";
import {
  ForbiddenError,
  NotFoundError,
  PlannerOnlyError,
} from "@/services/errors";
import { X_USER_ID_HEADER } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ tripId: string; memberId: string }>;
}

function optionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === "string";
}

/**
 * Replaces a member's arrival and departure dates. Omitting a date clears it,
 * so the member attends from the trip's start or until its end.
 */
export async function PUT(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad Request" }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Bad Request" }, { status: 400 });
  }

  const { arrivalDate, departureDate } = body as {
    arrivalDate?: unknown;
    departureDate?: unknown;
  };
  if (!optionalString(arrivalDate) || !optionalString(departureDate)) {
    return NextResponse.json(
      { error: "arrivalDate and departureDate must be strings when set" },
      { status: 400 },
    );
  }

  const { tripId, memberId } = await params;

  try {
    await setMemberStay(uid, tripId, memberId, { arrivalDate, departureDate });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof PlannerOnlyError || err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
