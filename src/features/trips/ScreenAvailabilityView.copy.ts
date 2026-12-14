export const SCREEN_AVAILABILITY_COPY = {
  loadingText: "Loading availability…",
  errorText: "Failed to load availability.",
  emptyDatesText: "No dates to display.",
  legendAllFree: "all free",
  legendConflictsYou: "conflicts you",
  legendNoneFree: "none free",
  legendSomeFree: "some free",
  bestWindowsSectionTitle: "Best windows",
  noBestWindowsText: "No windows with full availability yet.",
  conflictWarningPrefix: "⚠ overlaps ",
  freeCountLabel: (free: number, total: number) =>
    `${String(free)}/${String(total)}`,
  windowFreeLabel: (free: number, total: number) =>
    `${String(free)}/${String(total)} free`,
} as const;
