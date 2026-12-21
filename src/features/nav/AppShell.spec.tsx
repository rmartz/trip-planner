import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("next/navigation");
vi.mock("@/components/auth/AuthProvider");
vi.mock("@/hooks/use-unread-count");
vi.mock("@/features/trips/use-trips");

import { useRouter } from "next/navigation";
import { useAuthContext } from "@/components/auth/AuthProvider";
import { useUnreadCount } from "@/hooks/use-unread-count";
import { useTrips } from "@/features/trips/use-trips";
import { AppShell } from "./AppShell";
import type { AppShellProps } from "./AppShell";
import { APP_HEADER_COPY } from "./AppHeader.copy";
import { NOTIFICATION_BELL_COPY } from "./NotificationBell.copy";

function renderShell(header: AppShellProps["header"]) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AppShell header={header}>
        <p>page body</p>
      </AppShell>
    </QueryClientProvider>,
  );
}

const DRILLED_HEADER: AppShellProps["header"] = {
  variant: "drilled",
  title: "Trip overview",
  backHref: "/trips",
  backLabel: "Trips",
};

beforeEach(() => {
  vi.mocked(useRouter).mockReturnValue({
    push: vi.fn(),
    replace: vi.fn(),
  } as unknown as ReturnType<typeof useRouter>);
  vi.mocked(useAuthContext).mockReturnValue({
    user: null,
    profile: undefined,
    loading: false,
  });
  vi.mocked(useUnreadCount).mockReturnValue(0);
  vi.mocked(useTrips).mockReturnValue({
    data: [],
  } as unknown as ReturnType<typeof useTrips>);
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("AppShell home variant", () => {
  it("renders the notification bell", () => {
    renderShell({ variant: "home", title: "Trip Planner" });
    expect(
      screen.getByRole("button", { name: NOTIFICATION_BELL_COPY.label }),
    ).toBeDefined();
  });
});

describe("AppShell drilled variant", () => {
  it("renders a back link to the parent route", () => {
    renderShell(DRILLED_HEADER);
    expect(
      screen
        .getByRole("link", { name: APP_HEADER_COPY.ariaLabelBackTo("Trips") })
        .getAttribute("href"),
    ).toBe("/trips");
  });

  it("names the back link's destination on hover", () => {
    renderShell(DRILLED_HEADER);
    expect(
      screen
        .getByRole("link", { name: APP_HEADER_COPY.ariaLabelBackTo("Trips") })
        .getAttribute("title"),
    ).toBe(APP_HEADER_COPY.ariaLabelBackTo("Trips"));
  });

  it("does not fetch trips for the drawer", () => {
    renderShell(DRILLED_HEADER);
    expect(useTrips).not.toHaveBeenCalled();
  });

  it("does not subscribe to the unread count", () => {
    renderShell(DRILLED_HEADER);
    expect(useUnreadCount).not.toHaveBeenCalled();
  });
});

describe("AppShell content", () => {
  it("renders its children", () => {
    renderShell(DRILLED_HEADER);
    expect(screen.getByText("page body")).toBeDefined();
  });
});
