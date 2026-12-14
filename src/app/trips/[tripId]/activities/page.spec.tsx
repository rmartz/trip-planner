import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { VOTE_ROW_COPY } from "@/components/ui/VoteRow.copy";
import { SCREEN_ACTIVITIES_COPY } from "@/features/activities";
import { ACTIVITIES_TRIP_PAGE_COPY } from "./ActivitiesTripPageView.copy";

vi.mock("next/navigation", () => ({
  useParams: () => ({ tripId: "trip-1" }),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/features/nav", () => ({
  AppShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { uid: "uid-1" } }),
}));

vi.mock("@/features/trips", () => ({
  useTrip: () => ({ data: { name: "Seattle" }, isLoading: false }),
  useTripMembers: () => ({ data: [], isLoading: false, isError: false }),
}));

vi.mock("@/hooks/use-stops", () => ({
  useStops: () => ({
    data: { role: "guest", stops: [{ stopId: "stop-1" }] },
    isLoading: false,
    isError: false,
  }),
}));

import ActivitiesTripPage from "./page";

const COPY = ACTIVITIES_TRIP_PAGE_COPY;

function makeOption(activityId: string) {
  return {
    optionId: `option-${activityId}`,
    label: activityId,
    subject: { type: "activity", id: activityId },
  };
}

function jsonResponse(body: object, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

const ballotStatuses: number[] = [];

/** Serves two votable activities; each ballot takes the next queued status. */
function fakeFetch(url: string, init?: RequestInit) {
  if (url.endsWith("/ballot")) {
    return Promise.resolve(jsonResponse({}, ballotStatuses.shift()));
  }
  if (init?.method === "POST") {
    return Promise.resolve(jsonResponse({ activityId: "act-3" }, 201));
  }
  if (url.endsWith("/polls")) {
    return Promise.resolve(
      jsonResponse({
        polls: [
          {
            pollId: "activities-stop-1",
            createdAt: "2026-12-01T00:00:00.000Z",
            options: [makeOption("act-1"), makeOption("act-2")],
            tally: [],
            viewerVotes: {},
          },
        ],
      }),
    );
  }
  return Promise.resolve(
    jsonResponse({
      activities: [
        { activityId: "act-1", stopId: "stop-1", name: "Hiking" },
        { activityId: "act-2", stopId: "stop-1", name: "Kayaking" },
      ],
    }),
  );
}

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ActivitiesTripPage />
    </QueryClientProvider>,
  );
}

async function voteYesOn(name: string) {
  const card = (await screen.findByText(name)).closest("li");
  if (card === null) throw new Error("card not found");
  fireEvent.click(
    within(card).getByRole("button", { name: VOTE_ROW_COPY.yesLabel }),
  );
}

beforeEach(() => {
  ballotStatuses.length = 0;
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ActivitiesTripPage — failed votes", () => {
  it("keeps a failed vote's error after a later vote on another card saves", async () => {
    ballotStatuses.push(500, 200);
    renderPage();
    await voteYesOn("Hiking");
    await screen.findByRole("alert");
    await voteYesOn("Kayaking");
    await waitFor(() => {
      expect(ballotStatuses).toEqual([]);
    });
    expect(screen.getByRole("alert").closest("li")?.textContent).toContain(
      "Hiking",
    );
  });

  it("clears the error when the vote is cast again and saves", async () => {
    ballotStatuses.push(500, 200);
    renderPage();
    await voteYesOn("Hiking");
    await screen.findByRole("alert");
    await voteYesOn("Hiking");
    await waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });
});

describe("ActivitiesTripPage — proposing", () => {
  it("confirms the proposed activity once it is saved", async () => {
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", { name: COPY.proposeButton }),
    );
    fireEvent.change(
      await screen.findByLabelText(SCREEN_ACTIVITIES_COPY.nameLabel),
      { target: { value: "Cooking class" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: SCREEN_ACTIVITIES_COPY.submitButton }),
    );
    expect(
      await screen.findByText(COPY.proposedConfirmation("Cooking class")),
    ).toBeDefined();
  });
});
