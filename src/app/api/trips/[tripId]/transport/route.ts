import { type NextRequest, NextResponse } from "next/server";
import { getTransportForMember } from "@/services/transportation";
import { NotFoundError } from "@/services/errors";
import { X_USER_ID_HEADER } from "@/lib/constants";

interface RouteContext {
  params: Promise<{ tripId: string }>;
}

/**
 * The requester's transport entries for both directions, plus the drivers who
 * offered them a seat or whose car they ride in.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { tripId } = await params;
  try {
    return NextResponse.json(await getTransportForMember(uid, tripId));
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    throw err;
  }
}
