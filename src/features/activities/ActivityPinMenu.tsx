"use client";

import { PinIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TIME_OF_DAY_SLOTS_IN_DAY_ORDER } from "@/lib/activity-labels";
import type { ActivityPin, TimeOfDaySlot } from "@/lib/types/activity";
import { ACTIVITY_PIN_MENU_COPY as COPY } from "./ActivityPinMenu.copy";

const SLOT_BY_VALUE = new Map<string, TimeOfDaySlot>(
  TIME_OF_DAY_SLOTS_IN_DAY_ORDER.map((slot) => [slot, slot]),
);

/** Explicit highlight until the theme defines --accent (#696). */
const ITEM_CLASS =
  "data-highlighted:bg-zinc-100 dark:data-highlighted:bg-zinc-800";

const UNPINNED_VALUE = "unpinned";
const ANY_TIME_VALUE = "any-time";

function pinToValue(pin: ActivityPin): string {
  if (!pin.pinned) return UNPINNED_VALUE;
  return pin.slot ?? ANY_TIME_VALUE;
}

function valueToPin(value: string): ActivityPin {
  if (value === UNPINNED_VALUE) return { pinned: false };
  const slot = SLOT_BY_VALUE.get(value);
  return slot !== undefined ? { pinned: true, slot } : { pinned: true };
}

export interface ActivityPinMenuProps {
  activityName: string;
  pin: ActivityPin;
  onChange: (pin: ActivityPin) => void;
  /** A pin is saving: the choices are disabled, the trigger stays focusable. */
  isSaving?: boolean;
}

/** A Planner's menu to pin an activity, optionally to a time-of-day slot. */
export function ActivityPinMenu({
  activityName,
  isSaving = false,
  onChange,
  pin,
}: ActivityPinMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-busy={isSaving}
        aria-label={COPY.menuLabel(activityName)}
        render={<Button type="button" variant="outline" size="sm" />}
      >
        <PinIcon aria-hidden />
        {COPY.pinTrigger}
      </DropdownMenuTrigger>
      {/* Explicit colors until the theme defines --popover (#696). */}
      <DropdownMenuContent
        align="end"
        className="w-auto min-w-48 bg-white dark:bg-zinc-900"
      >
        <DropdownMenuRadioGroup
          value={pinToValue(pin)}
          onValueChange={(value: string) => {
            onChange(valueToPin(value));
          }}
        >
          <DropdownMenuRadioItem
            value={UNPINNED_VALUE}
            closeOnClick={true}
            disabled={isSaving}
            className={ITEM_CLASS}
          >
            {COPY.unpinnedOption}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem
            value={ANY_TIME_VALUE}
            closeOnClick={true}
            disabled={isSaving}
            className={ITEM_CLASS}
          >
            {COPY.anyTimeOption}
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>{COPY.slotGroupLabel}</DropdownMenuLabel>
            {TIME_OF_DAY_SLOTS_IN_DAY_ORDER.map((slot) => (
              <DropdownMenuRadioItem
                key={slot}
                value={slot}
                closeOnClick={true}
                disabled={isSaving}
                className={ITEM_CLASS}
              >
                {COPY.slotOption(slot)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
