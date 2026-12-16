import { slotLabel } from "@/lib/activity-labels";

export const ACTIVITY_PIN_MENU_COPY = {
  anyTimeOption: "Pinned, any time",
  menuLabel: (name: string) => `Pin options for ${name}`,
  pinTrigger: "Pin",
  slotGroupLabel: "Pinned to a time slot",
  slotOption: slotLabel,
  unpinnedOption: "Not pinned",
} as const;
