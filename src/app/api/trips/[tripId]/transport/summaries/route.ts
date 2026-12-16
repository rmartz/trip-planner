import { type NextRequest, NextResponse } from "next/server";
import { getTransportOverview } from "@/services/transportation";
import { NotFoundError, PlannerOnlyError } from "@/services/errors";
import { X_USER_ID_HEADER } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ tripId: string }>;
}

/**
 * Demand and supply for both directions with every entry. Planners only;
 * guests read their own transport from `GET …/transport`.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { tripId } = await params;
  try {
    return NextResponse.json(await getTransportOverview(uid, tripId));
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
