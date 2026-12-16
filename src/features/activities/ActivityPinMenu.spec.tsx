import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { TimeOfDaySlot } from "@/lib/types/activity";
import { ActivityPinMenu } from "./ActivityPinMenu";
import { ACTIVITY_PIN_MENU_COPY } from "./ActivityPinMenu.copy";

function openMenu() {
  fireEvent.click(
    screen.getByRole("button", {
      name: ACTIVITY_PIN_MENU_COPY.menuLabel("Kayak tour"),
    }),
  );
}

function checkedItem() {
  return screen
    .getAllByRole("menuitemradio")
    .find((item) => item.getAttribute("aria-checked") === "true")?.textContent;
}

describe("ActivityPinMenu", () => {
  it("checks the slot an activity is pinned to", async () => {
    render(
      <ActivityPinMenu
        activityName="Kayak tour"
        pin={{ pinned: true, slot: TimeOfDaySlot.Afternoon }}
        onChange={vi.fn()}
      />,
    );
    openMenu();
    await screen.findAllByRole("menuitemradio");
    expect(checkedItem()).toBe(
      ACTIVITY_PIN_MENU_COPY.slotOption(TimeOfDaySlot.Afternoon),
    );
  });

  it("checks Not pinned for an unpinned activity", async () => {
    render(
      <ActivityPinMenu
        activityName="Kayak tour"
        pin={{ pinned: false }}
        onChange={vi.fn()}
      />,
    );
    openMenu();
    await screen.findAllByRole("menuitemradio");
    expect(checkedItem()).toBe(ACTIVITY_PIN_MENU_COPY.unpinnedOption);
  });

  it("pins to a slot when one is chosen", async () => {
    const onChange = vi.fn();
    render(
      <ActivityPinMenu
        activityName="Kayak tour"
        pin={{ pinned: false }}
        onChange={onChange}
      />,
    );
    openMenu();
    fireEvent.click(
      await screen.findByRole("menuitemradio", {
        name: ACTIVITY_PIN_MENU_COPY.slotOption(TimeOfDaySlot.LateEvening),
      }),
    );
    expect(onChange).toHaveBeenCalledWith({
      pinned: true,
      slot: TimeOfDaySlot.LateEvening,
    });
  });

  it("pins without a slot from Pinned, any time", async () => {
    const onChange = vi.fn();
    render(
      <ActivityPinMenu
        activityName="Kayak tour"
        pin={{ pinned: true, slot: TimeOfDaySlot.Morning }}
        onChange={onChange}
      />,
    );
    openMenu();
    fireEvent.click(
      await screen.findByRole("menuitemradio", {
        name: ACTIVITY_PIN_MENU_COPY.anyTimeOption,
      }),
    );
    expect(onChange).toHaveBeenCalledWith({ pinned: true });
  });

  it("unpins from Not pinned", async () => {
    const onChange = vi.fn();
    render(
      <ActivityPinMenu
        activityName="Kayak tour"
        pin={{ pinned: true }}
        onChange={onChange}
      />,
    );
    openMenu();
    fireEvent.click(
      await screen.findByRole("menuitemradio", {
        name: ACTIVITY_PIN_MENU_COPY.unpinnedOption,
      }),
    );
    expect(onChange).toHaveBeenCalledWith({ pinned: false });
  });

  it("closes once a choice is made", async () => {
    render(
      <ActivityPinMenu
        activityName="Kayak tour"
        pin={{ pinned: false }}
        onChange={vi.fn()}
      />,
    );
    openMenu();
    fireEvent.click(
      await screen.findByRole("menuitemradio", {
        name: ACTIVITY_PIN_MENU_COPY.anyTimeOption,
      }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("menuitemradio")).toBeNull();
    });
  });

  it("disables the choices while a pin is saving", async () => {
    render(
      <ActivityPinMenu
        activityName="Kayak tour"
        pin={{ pinned: false }}
        onChange={vi.fn()}
        isSaving={true}
      />,
    );
    openMenu();
    const items = await screen.findAllByRole("menuitemradio");
    expect(
      items.every((item) => item.getAttribute("aria-disabled") === "true"),
    ).toBe(true);
  });

  it("keeps the trigger focusable while a pin is saving", () => {
    render(
      <ActivityPinMenu
        activityName="Kayak tour"
        pin={{ pinned: false }}
        onChange={vi.fn()}
        isSaving={true}
      />,
    );
    expect(
      screen
        .getByRole("button", {
          name: ACTIVITY_PIN_MENU_COPY.menuLabel("Kayak tour"),
        })
        .hasAttribute("disabled"),
    ).toBe(false);
  });
});
