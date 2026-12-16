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
import { type ActivityPin, TimeOfDaySlot } from "@/lib/types/activity";
import { ACTIVITY_PIN_MENU_COPY as COPY } from "./ActivityPinMenu.copy";

/** Slots in the order they fall in a day. */
const DAY_ORDER_SLOTS = [
  TimeOfDaySlot.EarlyMorning,
  TimeOfDaySlot.Morning,
  TimeOfDaySlot.Afternoon,
  TimeOfDaySlot.Evening,
  TimeOfDaySlot.LateEvening,
] as const;

const SLOT_BY_VALUE = new Map<string, TimeOfDaySlot>(
  DAY_ORDER_SLOTS.map((slot) => [slot, slot]),
);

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
  disabled?: boolean;
}

/** A Planner's menu to pin an activity, optionally to a time-of-day slot. */
export function ActivityPinMenu({
  activityName,
  disabled = false,
  onChange,
  pin,
}: ActivityPinMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        aria-label={COPY.menuLabel(activityName)}
        render={<Button type="button" variant="outline" size="sm" />}
      >
        <PinIcon aria-hidden />
        {COPY.pinTrigger}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={pinToValue(pin)}
          onValueChange={(value: string) => {
            onChange(valueToPin(value));
          }}
        >
          <DropdownMenuRadioItem value={UNPINNED_VALUE}>
            {COPY.unpinnedOption}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value={ANY_TIME_VALUE}>
            {COPY.anyTimeOption}
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>{COPY.slotGroupLabel}</DropdownMenuLabel>
            {DAY_ORDER_SLOTS.map((slot) => (
              <DropdownMenuRadioItem key={slot} value={slot}>
                {COPY.slotOption(slot)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
