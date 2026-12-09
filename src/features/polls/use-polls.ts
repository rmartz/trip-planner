"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { InterestVote } from "@/lib/types/interest-vote";
import type { PollWithTally } from "@/lib/types/poll";

interface PollJson extends Omit<PollWithTally, "createdAt"> {
  createdAt: string;
}

export function pollsQueryKey(tripId: string) {
  return ["polls", tripId] as const;
}

async function fetchPolls(tripId: string): Promise<PollWithTally[]> {
  const response = await fetch(`/api/trips/${tripId}/polls`);
  if (!response.ok) throw new Error("Failed to fetch polls");
  const data = (await response.json()) as { polls: PollJson[] };
  return data.polls.map((poll) => ({
    ...poll,
    createdAt: new Date(poll.createdAt),
  }));
}

/** The trip's polls, each with its tally and the signed-in member's votes. */
export function usePolls(tripId: string) {
  return useQuery({
    queryKey: pollsQueryKey(tripId),
    queryFn: () => fetchPolls(tripId),
    enabled: tripId.length > 0,
  });
}

export interface CastVoteInput {
  pollId: string;
  optionId: string;
  vote: InterestVote;
}

async function castVote(tripId: string, input: CastVoteInput): Promise<void> {
  const response = await fetch(
    `/api/trips/${tripId}/polls/${input.pollId}/ballot`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ votes: { [input.optionId]: input.vote } }),
    },
  );
  if (!response.ok) throw new Error("Failed to save vote");
}

/**
 * The cached polls with one vote of the viewer's already applied, so the
 * button and counts move as soon as the member taps.
 */
export function applyViewerVote(
  polls: PollWithTally[],
  { optionId, pollId, vote }: CastVoteInput,
): PollWithTally[] {
  return polls.map((poll) => {
    if (poll.pollId !== pollId) return poll;
    const previous = poll.viewerVotes[optionId];
    return {
      ...poll,
      viewerVotes: { ...poll.viewerVotes, [optionId]: vote },
      tally: poll.tally.map((entry) => {
        if (entry.optionId !== optionId || previous === vote) return entry;
        const counts = { ...entry.counts, [vote]: entry.counts[vote] + 1 };
        if (previous !== undefined) counts[previous] -= 1;
        return { ...entry, counts };
      }),
    };
  });
}

/** Casts or changes the signed-in member's vote on one poll option. */
export function useCastVote(tripId: string) {
  const queryClient = useQueryClient();
  const queryKey = pollsQueryKey(tripId);
  return useMutation({
    mutationFn: (input: CastVoteInput) => castVote(tripId, input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<PollWithTally[]>(queryKey);
      if (previous !== undefined) {
        queryClient.setQueryData(queryKey, applyViewerVote(previous, input));
      }
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(queryKey, context.previous);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: pollsQueryKey(tripId) });
    },
  });
}
