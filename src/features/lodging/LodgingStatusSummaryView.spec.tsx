import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LodgingStatus } from "@/lib/types/lodging";
import { LODGING_STATUS_CARD_COPY as COPY } from "./LodgingStatusCardView.copy";
import { LodgingStatusSummaryView } from "./LodgingStatusSummaryView";

describe("LodgingStatusSummaryView", () => {
  it("names the guests staying with a host", () => {
    render(
      <LodgingStatusSummaryView
        currentStatus={LodgingStatus.SecuredCapacity}
        guestCount={2}
        guestNames={["Jordan"]}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText(COPY.guestsStaying(["Jordan"]))).toBeDefined();
  });

  it("names no guests for a member who isn't hosting", () => {
    render(
      <LodgingStatusSummaryView
        currentStatus={LodgingStatus.SecuredPrivate}
        guestNames={["Jordan"]}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.queryByText(COPY.guestsStaying(["Jordan"]))).toBeNull();
  });

  it("starts editing from the Edit button", () => {
    const onEdit = vi.fn();
    render(
      <LodgingStatusSummaryView
        currentStatus={LodgingStatus.NeedLodging}
        guestNames={[]}
        onEdit={onEdit}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: COPY.edit }));
    expect(onEdit).toHaveBeenCalledOnce();
  });
});
