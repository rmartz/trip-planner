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

  return NextResponse.json({
    ...trip,
    startDate: trip.startDate.toISOString(),
    endDate: trip.endDate.toISOString(),
    createdAt: trip.createdAt.toISOString(),
    // Day keys in the server's zone, the same keys member stays are
    // validated against, so browsers in other zones see the same range.
    dayRange: {
      startDate: toDateKey(trip.startDate),
      endDate: toDateKey(trip.endDate),
    },
  });
}
