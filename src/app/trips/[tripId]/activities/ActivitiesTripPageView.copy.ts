import { slotLabel } from "@/lib/activity-labels";
import type { TimeOfDaySlot } from "@/lib/types/activity";

export const ACTIVITIES_TRIP_PAGE_COPY = {
  byNameSubheader: "by name:",
  editButton: "Edit",
  editButtonLabel: (name: string) => `Edit ${name}`,
  emptyText: "No activities have been proposed for this trip yet.",
  errorText: "Couldn't load activities for this trip. Please try again.",
  heading: "Activities",
  loadingText: "Loading activities…",
  maybeCategoryLabel: "M",
  noCategoryLabel: "N",
  pageTitle: "Activities",
  pinErrorText: "Couldn't change this pin. Please try again.",
  pinnedTag: "Pinned",
  pinnedToSlotTag: (slot: TimeOfDaySlot) => `Pinned · ${slotLabel(slot)}`,
  proposeButton: "Propose an activity",
  proposedByPrefix: "Proposed by",
  proposedConfirmation: (name: string) =>
    `Added “${name}”. Everyone on the trip can vote on it.`,
  timeHintPrefix: "Suggested time:",
  unknownMemberName: "Unknown member",
  voteErrorText: "Couldn't save your vote. Please try again.",
  yesCategoryLabel: "Y",
} as const;
