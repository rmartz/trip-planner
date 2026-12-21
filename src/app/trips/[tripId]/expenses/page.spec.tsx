import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ExpenseLinkedEntityType } from "@/lib/types/expense";
import { ExpensePreFillType } from "./ExpensesListPageView";
import { EXPENSES_LIST_PAGE_COPY } from "./ExpensesListPageView.copy";

const pushSpy = vi.fn();

vi.mock("next/navigation", () => ({
  useParams: () => ({ tripId: "trip-1" }),
  useRouter: () => ({ push: pushSpy }),
}));

vi.mock("@/features/nav/AppShell", () => ({
  AppShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/features/trips/TripShell", () => ({
  TripShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/features/trips/use-trip", () => ({
  useTrip: vi.fn(),
}));

vi.mock("@/hooks/use-stops", () => ({
  useStops: vi.fn(),
}));

vi.mock("@/hooks/use-expenses", () => ({
  useExpenses: vi
    .fn()
    .mockReturnValue({ data: [], isLoading: false, isError: false }),
}));

vi.mock("@/features/trips/use-trip-members", () => ({
  useTripMembers: vi.fn(),
}));

import { useStops } from "@/hooks/use-stops";
import { useTrip } from "@/features/trips/use-trip";
import { useTripMembers } from "@/features/trips/use-trip-members";
import ExpensesPage from "./page";

afterEach(() => {
  cleanup();
  pushSpy.mockReset();
  vi.clearAllMocks();
});

function mockTrip({ withMembers }: { withMembers: boolean }) {
  vi.mocked(useTrip).mockReturnValue({
    data: { name: "Paris Trip" },
    isError: false,
    isLoading: false,
  } as never);
  vi.mocked(useStops).mockReturnValue({
    data: {
      stops: [{ stopId: "stop-paris", name: "Paris", memberUids: ["uid-1"] }],
      role: "planner",
    },
  } as never);
  vi.mocked(useTripMembers).mockReturnValue({
    data: withMembers
      ? [
          { uid: "uid-1", displayName: "Alex" },
          { uid: "nam-1", displayName: "Riley*" },
        ]
      : [],
  } as never);
}

describe("ExpensesPage — quick-add wiring", () => {
  it("renders a single all-trip-members quick-add pill", () => {
    mockTrip({ withMembers: true });
    render(<ExpensesPage />);
    expect(
      screen
        .getAllByRole("button")
        .filter(
          (button) =>
            button.textContent ===
            EXPENSES_LIST_PAGE_COPY.preFillAllMembersLabel,
        ),
    ).toHaveLength(1);
  });

  it("does not render a quick-add pill before members load", () => {
    mockTrip({ withMembers: false });
    render(<ExpensesPage />);
    expect(
      screen.queryByText(EXPENSES_LIST_PAGE_COPY.preFillHeading),
    ).toBeNull();
  });

  it("pre-fills every trip member, linked to the trip's stop", () => {
    mockTrip({ withMembers: true });
    render(<ExpensesPage />);
    fireEvent.click(
      screen.getByRole("button", {
        name: EXPENSES_LIST_PAGE_COPY.preFillAllMembersLabel,
      }),
    );

    expect(pushSpy).toHaveBeenCalledWith(
      `/trips/trip-1/expenses/new?linkedEntityId=stop-paris&linkedEntityLabel=All+trip+members&linkedEntityType=${ExpenseLinkedEntityType.Stop}&participantMemberIds=uid-1%2Cnam-1`,
    );
  });
});

describe("ExpensePreFillType — coverage", () => {
  it("includes activity RSVP type for quick-add options", () => {
    expect(ExpensePreFillType.ActivityRsvp).toBe("activity_rsvp");
  });
});
