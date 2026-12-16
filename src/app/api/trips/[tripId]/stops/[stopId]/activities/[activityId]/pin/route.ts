import { type NextRequest, NextResponse } from "next/server";
import {
  ActivityPinForbiddenError,
  setActivityPin,
} from "@/services/activities";
import { NotFoundError } from "@/services/errors";
import { getTripMemberRole } from "@/services/trips";
import { parseActivityPinInput } from "@/lib/activities/pin-input";
import { X_USER_ID_HEADER } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ tripId: string; stopId: string; activityId: string }>;
}

/**
 * A Planner sets an activity's pin: `{ pinned: false }`, `{ pinned: true }` or
 * `{ pinned: true, slot }`. The body replaces the whole pin, so this is a PUT.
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
  const parsed = parseActivityPinInput(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { activityId, stopId, tripId } = await params;
  const role = await getTripMemberRole(tripId, uid);
  if (!role) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await setActivityPin(role, tripId, stopId, activityId, parsed.pin);
    return NextResponse.json({ activityId });
  } catch (err) {
    if (err instanceof ActivityPinForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    throw err;
  }
}
