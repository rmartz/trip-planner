import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { AvailabilityResponsesView } from "./AvailabilityResponsesView";
import { AVAILABILITY_RESPONSES_COPY } from "./AvailabilityResponsesView.copy";

afterEach(cleanup);

describe("AvailabilityResponsesView", () => {
  it("shows how many members have responded", () => {
    render(
      <AvailabilityResponsesView
        respondedCount={3}
        memberCount={5}
        waitingOnNames={["Morgan", "Taylor"]}
      />,
    );
    expect(
      screen.getByText(AVAILABILITY_RESPONSES_COPY.respondedSummary(3, 5)),
    ).toBeDefined();
  });

  it("lists members who have not responded", () => {
    render(
      <AvailabilityResponsesView
        respondedCount={3}
        memberCount={5}
        waitingOnNames={["Morgan", "Taylor"]}
      />,
    );
    expect(screen.getByTestId("availability-responses").textContent).toContain(
      `${AVAILABILITY_RESPONSES_COPY.waitingOnPrefix}Morgan, Taylor`,
    );
  });

  it("falls back to a placeholder for a member without a display name", () => {
    render(
      <AvailabilityResponsesView
        respondedCount={1}
        memberCount={2}
        waitingOnNames={[undefined]}
      />,
    );
    expect(screen.getByTestId("availability-responses").textContent).toContain(
      AVAILABILITY_RESPONSES_COPY.unnamedMember,
    );
  });

  it("says everyone has responded when nobody is outstanding", () => {
    render(
      <AvailabilityResponsesView
        respondedCount={2}
        memberCount={2}
        waitingOnNames={[]}
      />,
    );
    expect(
      screen.getByText(AVAILABILITY_RESPONSES_COPY.allResponded),
    ).toBeDefined();
  });
});
