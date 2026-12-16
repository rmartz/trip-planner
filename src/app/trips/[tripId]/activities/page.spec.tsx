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
import {
  ACTIVITY_PIN_MENU_COPY,
  SCREEN_ACTIVITIES_COPY,
} from "@/features/activities";
import { TimeOfDaySlot } from "@/lib/types/activity";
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

const viewer = vi.hoisted(() => ({ role: "guest" }));

vi.mock("@/hooks/use-stops", () => ({
  useStops: () => ({
    data: { role: viewer.role, stops: [{ stopId: "stop-1" }] },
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
const pollsStatuses: number[] = [];
const saveStatuses: number[] = [];
/** While set, saves stay pending until the returned promise resolves. */
let heldSave: Promise<void> | undefined;

function sentRequests(method: string) {
  return vi
    .mocked(fetch)
    .mock.calls.filter(([, init]) => init?.method === method);
}

/** Serves two votable activities; requests take their next queued status. */
async function fakeFetch(url: string, init?: RequestInit) {
  if (url.endsWith("/ballot")) {
    return jsonResponse({}, ballotStatuses.shift());
  }
  if (init?.method !== undefined) {
    await heldSave;
    return jsonResponse({ activityId: "act-3" }, saveStatuses.shift());
  }
  if (url.endsWith("/polls")) {
    return jsonResponse(
      {
        polls: [
          {
            pollId: "activities-stop-1",
            createdAt: "2026-12-01T00:00:00.000Z",
            options: [makeOption("act-1"), makeOption("act-2")],
            tally: [],
            viewerVotes: {},
          },
        ],
      },
      pollsStatuses.shift(),
    );
  }
  return jsonResponse({
    activities: [
      { activityId: "act-1", stopId: "stop-1", name: "Hiking" },
      {
        activityId: "act-2",
        stopId: "stop-2",
        name: "Kayaking",
        proposedBy: "uid-1",
        estimatedDurationMinutes: 45,
      },
    ],
  });
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <ActivitiesTripPage />
    </QueryClientProvider>,
  );
  return queryClient;
}

async function openEditForm() {
  fireEvent.click(
    await screen.findByRole("button", {
      name: COPY.editButtonLabel("Kayaking"),
    }),
  );
  return screen.findByLabelText(SCREEN_ACTIVITIES_COPY.nameLabel);
}

async function saveEditAs(name: string) {
  fireEvent.change(await openEditForm(), { target: { value: name } });
  fireEvent.click(
    screen.getByRole("button", { name: SCREEN_ACTIVITIES_COPY.saveButton }),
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
  viewer.role = "guest";
  ballotStatuses.length = 0;
  pollsStatuses.length = 0;
  saveStatuses.length = 0;
  heldSave = undefined;
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ActivitiesTripPage — failed votes", () => {
  it("keeps a failed vote's error after a later vote on another card saves", async () => {
    ballotStatuses.push(500, 200);
    const queryClient = renderPage();
    await voteYesOn("Hiking");
    await screen.findByRole("alert");
    await voteYesOn("Kayaking");
    await waitFor(() => {
      expect(sentRequests("PUT").length).toBe(2);
      expect(queryClient.isMutating()).toBe(0);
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

describe("ActivitiesTripPage — refetch failure", () => {
  it("keeps the list when polls fail to refetch after a vote", async () => {
    pollsStatuses.push(200, 500);
    const queryClient = renderPage();
    await voteYesOn("Hiking");
    await waitFor(() => {
      expect(queryClient.getQueryState(["polls", "trip-1"])?.status).toBe(
        "error",
      );
    });
    expect(screen.getByText("Hiking")).toBeDefined();
  });

  it("shows the load error when polls never load", async () => {
    pollsStatuses.push(500);
    renderPage();
    expect(await screen.findByText(COPY.errorText)).toBeDefined();
  });
});

describe("ActivitiesTripPage — editing", () => {
  it("prefills the form with the activity", async () => {
    renderPage();
    expect((await openEditForm()).getAttribute("value")).toBe("Kayaking");
  });

  it("saves to the activity's own stop", async () => {
    renderPage();
    await saveEditAs("Sea kayaking");
    await waitFor(() => {
      expect(sentRequests("PUT").map(([url]) => url)).toEqual([
        "/api/trips/trip-1/stops/stop-2/activities/act-2",
      ]);
    });
  });

  it("keeps the form open with an error when saving fails", async () => {
    saveStatuses.push(500);
    renderPage();
    await saveEditAs("Sea kayaking");
    expect(
      await screen.findByText(SCREEN_ACTIVITIES_COPY.saveError),
    ).toBeDefined();
  });
});

describe("ActivitiesTripPage — closing the form", () => {
  it("stays open when dismissed while a save is pending", async () => {
    heldSave = new Promise(() => undefined);
    renderPage();
    await saveEditAs("Sea kayaking");
    await waitFor(() => {
      expect(sentRequests("PUT").length).toBe(1);
    });
    fireEvent.keyDown(document.body, { key: "Escape" });
    // The closing sheet stays mounted for its exit transition, so check its state.
    expect(screen.getByRole("dialog").hasAttribute("data-open")).toBe(true);
  });

  it("closes when dismissed with no save pending", async () => {
    renderPage();
    await openEditForm();
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => {
      expect(
        screen.queryByLabelText(SCREEN_ACTIVITIES_COPY.nameLabel),
      ).toBeNull();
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

describe("ActivitiesTripPage — pins", () => {
  async function pinKayakingToEvening() {
    fireEvent.click(
      await screen.findByRole("button", {
        name: ACTIVITY_PIN_MENU_COPY.menuLabel("Kayaking"),
      }),
    );
    fireEvent.click(
      await screen.findByRole("menuitemradio", {
        name: ACTIVITY_PIN_MENU_COPY.slotOption(TimeOfDaySlot.Evening),
      }),
    );
  }

  it("saves a Planner's pin to the activity's own stop", async () => {
    viewer.role = "planner";
    renderPage();
    await pinKayakingToEvening();
    await waitFor(() => {
      expect(
        sentRequests("PUT").map(([url, init]) => [url, init?.body]),
      ).toEqual([
        [
          "/api/trips/trip-1/stops/stop-2/activities/act-2/pin",
          JSON.stringify({ pinned: true, slot: "evening" }),
        ],
      ]);
    });
  });

  it("shows the pin error on the card when the pin fails", async () => {
    viewer.role = "planner";
    saveStatuses.push(500);
    renderPage();
    await pinKayakingToEvening();
    expect((await screen.findByRole("alert")).textContent).toBe(
      COPY.pinErrorText,
    );
  });
});
