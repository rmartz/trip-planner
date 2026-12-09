import type { DocumentData } from "firebase/firestore";
import { z } from "zod";
import { InterestVote } from "@/lib/types/interest-vote";
import { PollBallotType, PollStatus } from "@/lib/types/poll";
import type { Poll, PollOption, YesMaybeNoBallot } from "@/lib/types/poll";
import { toDate, toEnumWithDefault } from "./helpers";

const pollOptionSchema = z.object({
  optionId: z.string(),
  label: z.string(),
  subject: z
    .object({ type: z.literal("activity"), id: z.string() })
    .optional(),
});

function toPollOptions(value: unknown): PollOption[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const result = pollOptionSchema.safeParse(item);
    return result.success ? [result.data] : [];
  });
}

export function firebaseToPoll(
  pollId: string,
  tripId: string,
  data: DocumentData,
): Poll {
  return {
    pollId,
    tripId,
    title: (data["title"] as string | undefined) ?? "",
    ballotType: toEnumWithDefault(
      PollBallotType,
      data["ballotType"],
      PollBallotType.YesMaybeNo,
      "ballotType",
    ),
    status: toEnumWithDefault(
      PollStatus,
      data["status"],
      PollStatus.Open,
      "status",
    ),
    options: toPollOptions(data["options"]),
    createdBy: (data["createdBy"] as string | undefined) ?? "",
    createdAt: toDate(data["createdAt"], "createdAt"),
  };
}

/**
 * The stored poll fields, minus `createdAt`: the service writes that as a
 * server timestamp so the Admin and client SDK `Timestamp` types never mix.
 */
export function pollToFirebase(
  poll: Omit<Poll, "pollId" | "tripId" | "createdAt">,
): {
  title: string;
  ballotType: PollBallotType;
  status: PollStatus;
  options: PollOption[];
  createdBy: string;
} {
  return {
    title: poll.title,
    ballotType: poll.ballotType,
    status: poll.status,
    options: poll.options.map((option) => ({
      optionId: option.optionId,
      label: option.label,
      ...(option.subject !== undefined ? { subject: option.subject } : {}),
    })),
    createdBy: poll.createdBy,
  };
}

const voteSchema = z.enum(InterestVote);

export function firebaseToYesMaybeNoBallot(
  uid: string,
  data: DocumentData,
): YesMaybeNoBallot {
  const raw = data["votes"] as unknown;
  const votes: Record<string, InterestVote> = {};
  if (typeof raw === "object" && raw !== null) {
    for (const [optionId, value] of Object.entries(raw)) {
      const result = voteSchema.safeParse(value);
      if (result.success) votes[optionId] = result.data;
    }
  }
  return { uid, votes };
}

export function yesMaybeNoBallotToFirebase(ballot: YesMaybeNoBallot): {
  votes: Record<string, InterestVote>;
} {
  return { votes: { ...ballot.votes } };
}
