import { TimeOfDaySlot } from "@/lib/types/activity";

const SLOT_LABELS: Record<TimeOfDaySlot, string> = {
  [TimeOfDaySlot.Afternoon]: "Afternoon",
  [TimeOfDaySlot.EarlyMorning]: "Early Morning",
  [TimeOfDaySlot.Evening]: "Evening",
  [TimeOfDaySlot.LateEvening]: "Late Evening",
  [TimeOfDaySlot.Morning]: "Morning",
};

/** Every time-of-day slot, in the order they fall in a day. */
export const TIME_OF_DAY_SLOTS_IN_DAY_ORDER = [
  TimeOfDaySlot.EarlyMorning,
  TimeOfDaySlot.Morning,
  TimeOfDaySlot.Afternoon,
  TimeOfDaySlot.Evening,
  TimeOfDaySlot.LateEvening,
] as const;

export function slotLabel(slot: TimeOfDaySlot): string {
  return SLOT_LABELS[slot];
}
