import { type NextRequest, NextResponse } from "next/server";
import {
  createActivityProposal,
  getActivitiesForTrip,
} from "@/services/activities";
import { NotFoundError } from "@/services/errors";
import { getTripMemberRole } from "@/services/trips";
import { parseActivityProposalInput } from "@/lib/activities/proposal-input";
import { X_USER_ID_HEADER } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ tripId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { tripId } = await params;
  const role = await getTripMemberRole(tripId, uid);
  if (!role) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const activities = await getActivitiesForTrip(tripId);
  return NextResponse.json({ activities });
}

/** Any trip member proposes an activity on one of the trip's stops. */
export async function POST(request: NextRequest, { params }: RouteContext) {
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

  const { stopId: rawStopId, ...proposal } = body as Record<string, unknown>;
  const stopId = typeof rawStopId === "string" ? rawStopId.trim() : "";
  if (!stopId) {
    return NextResponse.json({ error: "stopId is required" }, { status: 400 });
  }
  const parsed = parseActivityProposalInput(proposal);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { tripId } = await params;
  const role = await getTripMemberRole(tripId, uid);
  if (!role) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const activityId = await createActivityProposal(
      uid,
      tripId,
      stopId,
      parsed.input,
    );
    return NextResponse.json({ activityId }, { status: 201 });
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    throw err;
  }
}
