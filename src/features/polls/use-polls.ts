"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SAVE_TIMEOUT_MS } from "@/lib/constants";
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
      // Later votes wait for this one, so a hung request must not hold them.
      signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
    },
  );
  if (!response.ok) throw new Error("Failed to save vote");
}

interface ViewerVoteChange {
  pollId: string;
  optionId: string;
  /** Removes the viewer's vote when undefined. */
  vote: InterestVote | undefined;
}

/**
 * The cached polls with one vote of the viewer's already applied, so the
 * button and counts move as soon as the member taps. `voters` and `score` keep
 * their old values until the refetch that follows the save.
 */
export function applyViewerVote(
  polls: PollWithTally[],
  { optionId, pollId, vote }: ViewerVoteChange,
): PollWithTally[] {
  return polls.map((poll) => {
    if (poll.pollId !== pollId) return poll;
    const { [optionId]: previous, ...otherVotes } = poll.viewerVotes;
    return {
      ...poll,
      viewerVotes:
        vote !== undefined ? { ...otherVotes, [optionId]: vote } : otherVotes,
      tally: poll.tally.map((entry) => {
        if (entry.optionId !== optionId || previous === vote) return entry;
        const counts = { ...entry.counts };
        if (vote !== undefined) counts[vote] += 1;
        if (previous !== undefined) counts[previous] -= 1;
        return { ...entry, counts };
      }),
    };
  });
}

function viewerVoteOn(
  polls: PollWithTally[] | undefined,
  { optionId, pollId }: CastVoteInput,
): InterestVote | undefined {
  return polls?.find((poll) => poll.pollId === pollId)?.viewerVotes[optionId];
}

/**
 * Casts or changes the signed-in member's vote on one poll option. Votes on a
 * trip are sent one at a time, in tap order, so the last tap is what is saved.
 */
export function useCastVote(tripId: string) {
  const queryClient = useQueryClient();
  const queryKey = pollsQueryKey(tripId);
  const mutationKey = ["cast-vote", tripId];
  return useMutation({
    mutationKey,
    scope: { id: `cast-vote-${tripId}` },
    mutationFn: (input: CastVoteInput) => castVote(tripId, input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey });
      const polls = queryClient.getQueryData<PollWithTally[]>(queryKey);
      if (polls !== undefined) {
        queryClient.setQueryData(queryKey, applyViewerVote(polls, input));
      }
      return { previousVote: viewerVoteOn(polls, input) };
    },
    onError: (_error, input, context) => {
      const polls = queryClient.getQueryData<PollWithTally[]>(queryKey);
      // Undo only this vote, and only if no later tap has replaced it.
      if (polls === undefined || viewerVoteOn(polls, input) !== input.vote) {
        return;
      }
      queryClient.setQueryData(
        queryKey,
        applyViewerVote(polls, { ...input, vote: context?.previousVote }),
      );
    },
    onSettled: () => {
      // Refetch after the last pending vote only: an earlier refetch would
      // briefly undo the votes still waiting to be saved.
      if (queryClient.isMutating({ mutationKey }) === 1) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}
