import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DeclineAcceptedOfferConfirmView } from "./DeclineAcceptedOfferConfirmView";
import { DECLINE_ACCEPTED_OFFER_CONFIRM_COPY } from "./DeclineAcceptedOfferConfirmView.copy";

afterEach(cleanup);

describe("DeclineAcceptedOfferConfirmView", () => {
  it("names the host in the body", () => {
    render(
      <DeclineAcceptedOfferConfirmView
        hostName="Priya"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(
      screen.getByText(DECLINE_ACCEPTED_OFFER_CONFIRM_COPY.body("Priya")),
    ).toBeDefined();
  });

  it("moves focus to the cancel button when it opens", () => {
    render(
      <DeclineAcceptedOfferConfirmView
        hostName="Priya"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(document.activeElement?.textContent).toBe(
      DECLINE_ACCEPTED_OFFER_CONFIRM_COPY.cancelButton,
    );
  });

  it("calls onConfirm from the confirm button", () => {
    const onConfirm = vi.fn();
    render(
      <DeclineAcceptedOfferConfirmView
        hostName="Priya"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: DECLINE_ACCEPTED_OFFER_CONFIRM_COPY.confirmButton,
      }),
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("calls onCancel from the cancel button", () => {
    const onCancel = vi.fn();
    render(
      <DeclineAcceptedOfferConfirmView
        hostName="Priya"
        onCancel={onCancel}
        onConfirm={vi.fn()}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: DECLINE_ACCEPTED_OFFER_CONFIRM_COPY.cancelButton,
      }),
    );
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
