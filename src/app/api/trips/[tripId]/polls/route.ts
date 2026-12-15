import { type NextRequest, NextResponse } from "next/server";
import { getPollsWithTally } from "@/services/polls";
import { getTripMemberRole } from "@/services/trips";
import { X_USER_ID_HEADER } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ tripId: string }>;
}

/** The trip's polls with tallies (voters by uid) and the caller's own votes. */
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

  const polls = await getPollsWithTally(tripId, uid);
  return NextResponse.json({
    polls: polls.map((poll) => ({
      ...poll,
      createdAt: poll.createdAt.toISOString(),
    })),
  });
}
