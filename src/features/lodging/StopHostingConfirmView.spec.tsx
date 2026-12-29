import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  StopHostingConfirmView,
  type StopHostingConfirmViewProps,
} from "./StopHostingConfirmView";
import { STOP_HOSTING_CONFIRM_COPY as COPY } from "./StopHostingConfirmView.copy";

function renderConfirm(overrides: Partial<StopHostingConfirmViewProps> = {}) {
  const onCancel = vi.fn();
  const onConfirm = vi.fn();
  render(
    <StopHostingConfirmView
      guestNames={[]}
      invitedNames={[]}
      onCancel={onCancel}
      onConfirm={onConfirm}
      {...overrides}
    />,
  );
  return { onCancel, onConfirm };
}

describe("StopHostingConfirmView", () => {
  it("names the guests who will need a place again", () => {
    renderConfirm({ guestNames: ["Jordan", "Taylor"] });
    expect(
      screen.getByText(COPY.guestsReleased(["Jordan", "Taylor"])),
    ).toBeDefined();
  });

  it("names the invitations that will be withdrawn", () => {
    renderConfirm({ invitedNames: ["Morgan"] });
    expect(screen.getByText(COPY.invitesWithdrawn(["Morgan"]))).toBeDefined();
  });

  it("covers guests and invitations in one warning", () => {
    renderConfirm({ guestNames: ["Taylor"], invitedNames: ["Morgan"] });
    expect(screen.getAllByRole("alertdialog").length).toBe(1);
  });

  it("leaves out the guests line when nobody has accepted", () => {
    renderConfirm({ invitedNames: ["Morgan"] });
    expect(screen.queryByText(/need a place again/)).toBeNull();
  });

  it("leaves out the invitations line when nobody is waiting on one", () => {
    renderConfirm({ guestNames: ["Taylor"] });
    expect(screen.queryByText(/will be withdrawn/)).toBeNull();
  });

  it("confirms", () => {
    const { onConfirm } = renderConfirm({ guestNames: ["Taylor"] });
    fireEvent.click(screen.getByRole("button", { name: COPY.confirmButton }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("cancels", () => {
    const { onCancel } = renderConfirm({ guestNames: ["Taylor"] });
    fireEvent.click(screen.getByRole("button", { name: COPY.cancelButton }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe("STOP_HOSTING_CONFIRM_COPY", () => {
  it("joins three names with commas and 'and'", () => {
    expect(COPY.invitesWithdrawn(["Jordan", "Morgan", "Sam"])).toBe(
      "Your invitations to Jordan, Morgan and Sam will be withdrawn.",
    );
  });

  it("speaks of one guest in the singular", () => {
    expect(COPY.guestsReleased(["Taylor"])).toBe(
      "Taylor is staying with you and will need a place again.",
    );
  });
});
