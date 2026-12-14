// Runs the real form and hook against the real API route, so a mismatch between
// what the form sends and what the route accepts fails here.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextRequest } from "next/server";
import { X_USER_ID_HEADER } from "@/lib/constants";
import { CREATE_TRIP_PAGE_COPY } from "./copy";

vi.mock("next/navigation");
vi.mock("@/services/trips", () => ({
  createTripForUser: vi.fn(),
  getTripsForUser: vi.fn(),
}));
vi.mock("@/features/nav/AppShell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import { useRouter } from "next/navigation";
import { POST } from "@/app/api/trips/route";
import { createTripForUser } from "@/services/trips";
import CreateTripPage from "./page";

const originalTz = process.env["TZ"];
const push = vi.fn();

function submitTrip() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CreateTripPage />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText(CREATE_TRIP_PAGE_COPY.nameLabel), {
    target: { value: "Portland Weekend" },
  });
  fireEvent.change(
    screen.getByLabelText(CREATE_TRIP_PAGE_COPY.startDateLabel),
    { target: { value: "2027-02-10" } },
  );
  fireEvent.change(screen.getByLabelText(CREATE_TRIP_PAGE_COPY.endDateLabel), {
    target: { value: "2027-02-13" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: CREATE_TRIP_PAGE_COPY.submitButton }),
  );
}

beforeEach(() => {
  vi.mocked(useRouter).mockReturnValue({
    push,
  } as unknown as ReturnType<typeof useRouter>);
  vi.stubGlobal("fetch", (url: string, init: { body: string }) =>
    POST(
      new NextRequest(new URL(url, "http://localhost"), {
        method: "POST",
        headers: { [X_USER_ID_HEADER]: "uid-alex" },
        body: init.body,
      }),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  if (originalTz === undefined) delete process.env["TZ"];
  else process.env["TZ"] = originalTz;
});

describe("New trip form against POST /api/trips", () => {
  it.each(["America/Los_Angeles", "Asia/Tokyo"])(
    "creates the trip on the picked calendar days in %s",
    async (timeZone) => {
      process.env["TZ"] = timeZone;
      vi.mocked(createTripForUser).mockResolvedValue("trip-new");

      submitTrip();

      await waitFor(() => {
        expect(createTripForUser).toHaveBeenCalledWith(
          "uid-alex",
          "Portland Weekend",
          new Date(2027, 1, 10),
          new Date(2027, 1, 13),
        );
      });
    },
  );

  it("opens the created trip", async () => {
    vi.mocked(createTripForUser).mockResolvedValue("trip-new");

    submitTrip();

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/trips/trip-new");
    });
  });

  it("keeps the button disabled after the trip is created", async () => {
    vi.mocked(createTripForUser).mockResolvedValue("trip-new");

    submitTrip();

    await waitFor(() => {
      expect(push).toHaveBeenCalled();
    });
    expect(
      screen
        .getByRole("button", { name: CREATE_TRIP_PAGE_COPY.submitButton })
        .hasAttribute("disabled"),
    ).toBe(true);
  });

  it("shows an error when the request fails", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.resolve(new Response(undefined, { status: 500 })),
    );

    submitTrip();

    expect((await screen.findByRole("alert")).textContent).toBe(
      CREATE_TRIP_PAGE_COPY.errorCreateFailed,
    );
  });

  it("keeps what was typed when the request fails", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.resolve(new Response(undefined, { status: 500 })),
    );

    submitTrip();

    await screen.findByRole("alert");
    expect(
      [
        CREATE_TRIP_PAGE_COPY.nameLabel,
        CREATE_TRIP_PAGE_COPY.startDateLabel,
        CREATE_TRIP_PAGE_COPY.endDateLabel,
      ].map((label) => screen.getByLabelText<HTMLInputElement>(label).value),
    ).toEqual(["Portland Weekend", "2027-02-10", "2027-02-13"]);
  });
});
