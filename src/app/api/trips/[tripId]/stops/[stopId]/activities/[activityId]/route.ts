import { type NextRequest, NextResponse } from "next/server";
import {
  ActivityEditForbiddenError,
  updateActivityProposal,
} from "@/services/activities";
import { NotFoundError } from "@/services/errors";
import { getTripMemberRole } from "@/services/trips";
import { parseActivityProposalInput } from "@/lib/activities/proposal-input";
import { X_USER_ID_HEADER } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ tripId: string; stopId: string; activityId: string }>;
}

/**
 * The proposer or a Planner replaces an activity's proposal fields. Optional
 * fields the body leaves out are removed, so this is a PUT, not a PATCH.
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
  const parsed = parseActivityProposalInput(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { activityId, stopId, tripId } = await params;
  const role = await getTripMemberRole(tripId, uid);
  if (!role) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await updateActivityProposal(
      uid,
      role,
      tripId,
      stopId,
      activityId,
      parsed.input,
    );
    return NextResponse.json({ activityId });
  } catch (err) {
    if (err instanceof ActivityEditForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    throw err;
  }
}
