import { type NextRequest, NextResponse } from "next/server";
import { setMemberSortedOwnTransport } from "@/services/transport-status";
import { NotFoundError, PlannerOnlyError } from "@/services/errors";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { isTransportDirection } from "@/lib/firebase/schema/transportation";

interface RouteContext {
  params: Promise<{ tripId: string; direction: string; memberId: string }>;
}

/** Marks a non-account member as making their own way (`{ sorted }`). Planners only. */
export async function PUT(request: NextRequest, { params }: RouteContext) {
  const uid = request.headers.get(X_USER_ID_HEADER);
  if (!uid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { tripId, direction, memberId } = await params;
  if (!isTransportDirection(direction)) {
    return NextResponse.json({ error: "Unknown direction" }, { status: 404 });
  }

  let sorted: unknown;
  try {
    const parsed: unknown = await request.json();
    sorted =
      parsed !== null && typeof parsed === "object"
        ? (parsed as { sorted?: unknown }).sorted
        : undefined;
  } catch {
    return NextResponse.json({ error: "Bad Request" }, { status: 400 });
  }
  if (typeof sorted !== "boolean") {
    return NextResponse.json(
      { error: "sorted must be a boolean" },
      { status: 400 },
    );
  }

  try {
    await setMemberSortedOwnTransport(uid, tripId, direction, memberId, sorted);
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof PlannerOnlyError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    throw err;
  }
  return NextResponse.json({ ok: true });
}
