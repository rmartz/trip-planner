import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { InterestVote } from "@/lib/types/interest-vote";
import {
  PollBallotType,
  PollStatus,
  type PollWithTally,
} from "@/lib/types/poll";
import { pollsQueryKey, useCastVote } from "./use-polls";

const QUERY_KEY = pollsQueryKey("trip-1");

function makePoll(): PollWithTally {
  return {
    pollId: "poll-1",
    tripId: "trip-1",
    title: "Activities",
    ballotType: PollBallotType.YesMaybeNo,
    status: PollStatus.Open,
    options: [
      { optionId: "opt-1", label: "Kayak" },
      { optionId: "opt-2", label: "Ferry" },
    ],
    createdBy: "uid-alex",
    createdAt: new Date("2026-11-01T00:00:00Z"),
    tally: [],
    viewerVotes: { "opt-1": InterestVote.Maybe },
  };
}

interface SentBallot {
  body: unknown;
  respond: (status: number) => void;
}

/** Ballots sent so far; each stays pending until its `respond` is called. */
let sent: SentBallot[] = [];

function setup() {
  const queryClient = new QueryClient();
  queryClient.setQueryData(QUERY_KEY, [makePoll()]);
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useCastVote("trip-1"), { wrapper });
  const vote = (optionId: string, choice: InterestVote) => {
    result.current.mutate({ pollId: "poll-1", optionId, vote: choice });
  };
  const viewerVotes = () =>
    queryClient.getQueryData<PollWithTally[]>(QUERY_KEY)?.[0]?.viewerVotes;
  return { invalidate, queryClient, viewerVotes, vote };
}

async function respondTo(index: number, status: number) {
  await waitFor(() => {
    expect(sent.length).toBeGreaterThan(index);
  });
  sent[index]?.respond(status);
}

beforeEach(() => {
  sent = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((resolve) => {
          sent.push({
            body: JSON.parse(init.body as string),
            respond: (status) => {
              resolve(new Response("{}", { status }));
            },
          });
        }),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useCastVote", () => {
  it("holds a second vote until the first has settled", async () => {
    const { viewerVotes, vote } = setup();
    vote("opt-1", InterestVote.Yes);
    vote("opt-1", InterestVote.No);
    await waitFor(() => {
      expect(viewerVotes()).toEqual({ "opt-1": InterestVote.No });
    });
    expect(sent.map(({ body }) => body)).toEqual([
      { votes: { "opt-1": InterestVote.Yes } },
    ]);
  });

  it("sends the held vote once the first has settled", async () => {
    const { vote } = setup();
    vote("opt-1", InterestVote.Yes);
    vote("opt-1", InterestVote.No);
    await respondTo(0, 200);
    await waitFor(() => {
      expect(sent[1]?.body).toEqual({ votes: { "opt-1": InterestVote.No } });
    });
  });

  it("restores the previous vote when the save fails", async () => {
    const { viewerVotes, vote } = setup();
    vote("opt-1", InterestVote.Yes);
    await waitFor(() => {
      expect(viewerVotes()).toEqual({ "opt-1": InterestVote.Yes });
    });
    await respondTo(0, 500);
    await waitFor(() => {
      expect(viewerVotes()).toEqual({ "opt-1": InterestVote.Maybe });
    });
  });

  it("keeps a pending vote on another option when an earlier one fails", async () => {
    const { viewerVotes, vote } = setup();
    vote("opt-1", InterestVote.Yes);
    vote("opt-2", InterestVote.No);
    await respondTo(0, 500);
    await waitFor(() => {
      expect(viewerVotes()).toEqual({
        "opt-1": InterestVote.Maybe,
        "opt-2": InterestVote.No,
      });
    });
  });

  it("keeps a newer vote on the same option when the older one fails", async () => {
    const { viewerVotes, vote } = setup();
    vote("opt-1", InterestVote.Yes);
    vote("opt-1", InterestVote.No);
    await respondTo(0, 500);
    await waitFor(() => {
      expect(sent.length).toBe(2);
    });
    expect(viewerVotes()).toEqual({ "opt-1": InterestVote.No });
  });

  it("refetches once, after the last pending vote settles", async () => {
    const { invalidate, queryClient, vote } = setup();
    vote("opt-1", InterestVote.Yes);
    vote("opt-2", InterestVote.No);
    await respondTo(0, 200);
    await respondTo(1, 200);
    await waitFor(() => {
      expect(queryClient.isMutating()).toBe(0);
    });
    expect(invalidate).toHaveBeenCalledTimes(1);
  });
});
