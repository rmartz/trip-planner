import { type NextRequest, NextResponse } from "next/server";
import { getTripById, getTripMemberRole } from "@/services/trips";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { toDateKey } from "@/lib/dates";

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
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const trip = await getTripById(tripId);
  if (!trip) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Trip dates are calendar days: send them as YYYY-MM-DD (as GET /api/trips
  // does) so the client parses them as local dates, not UTC instants (#506).
  return NextResponse.json({
    ...trip,
    startDate: toDateKey(trip.startDate),
    endDate: toDateKey(trip.endDate),
    createdAt: trip.createdAt.toISOString(),
  });
}
