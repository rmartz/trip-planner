import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { NotFoundError } from "@/services/errors";
import {
  castVotes,
  PollClosedError,
  UnknownPollOptionError,
} from "@/services/polls";
import { getTripMemberRole } from "@/services/trips";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { InterestVote } from "@/lib/types/interest-vote";

interface RouteContext {
  params: Promise<{ tripId: string; pollId: string }>;
}

const ballotBodySchema = z.object({
  votes: z
    .record(z.string().min(1), z.enum(InterestVote))
    .refine((votes) => Object.keys(votes).length > 0, {
      message: "votes must not be empty",
    }),
});

/**
 * Any account member casts or changes votes on some of a poll's options:
 * `{ votes: { [optionId]: "yes" | "maybe" | "no" } }`. Other votes are kept.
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
  const parsed = ballotBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid votes" }, { status: 400 });
  }

  const { pollId, tripId } = await params;
  const role = await getTripMemberRole(tripId, uid);
  if (!role) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await castVotes(uid, tripId, pollId, parsed.data.votes);
    return NextResponse.json({ pollId });
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof UnknownPollOptionError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof PollClosedError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
}
