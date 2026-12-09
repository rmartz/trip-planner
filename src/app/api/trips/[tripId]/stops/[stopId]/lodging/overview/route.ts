import { type NextRequest, NextResponse } from "next/server";
import { getLodgingOverview } from "@/services/lodging-overview";
import { NotFoundError, PlannerOnlyError } from "@/services/errors";
import { X_USER_ID_HEADER } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ tripId: string; stopId: string }>;
}

/** Every lodging record for the stop with demand and supply. Planners only. */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { tripId, stopId } = await params;
  try {
    const overview = await getLodgingOverview(uid, tripId, stopId);
    return NextResponse.json({
      ...overview,
      records: overview.records.map((record) => ({
        ...record,
        updatedAt: record.updatedAt.toISOString(),
      })),
    });
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof PlannerOnlyError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    throw err;
  }
}
