export const SCREEN_AVAILABILITY_COPY = {
  bestWindowsSectionTitle: "Best windows",
  conflictWarningPrefix: "⚠ overlaps ",
  emptyDatesText: "No dates to display.",
  errorText: "Failed to load availability.",
  freeCountLabel: (free: number, total: number) =>
    `${String(free)}/${String(total)}`,
  legendAllFree: "all free",
  legendConflictsYou: "conflicts you",
  legendNoneFree: "none free",
  legendSomeFree: "some free",
  loadingText: "Loading availability…",
  noBestWindowsText: "No windows with full availability yet.",
  windowFreeLabel: (free: number, total: number) =>
    `${String(free)}/${String(total)} free`,
} as const;
