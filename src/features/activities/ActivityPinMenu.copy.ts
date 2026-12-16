import { slotLabel } from "@/lib/activity-labels";
import type { TimeOfDaySlot } from "@/lib/types/activity";

export const ACTIVITY_PIN_MENU_COPY = {
  anyTimeOption: "Pinned, any time",
  menuLabel: (name: string) => `Pin options for ${name}`,
  pinnedTag: "Pinned",
  pinnedToSlotTag: (slot: TimeOfDaySlot) => `Pinned · ${slotLabel(slot)}`,
  pinTrigger: "Pin",
  slotGroupLabel: "Pinned to a time slot",
  slotOption: slotLabel,
  unpinnedOption: "Not pinned",
} as const;
