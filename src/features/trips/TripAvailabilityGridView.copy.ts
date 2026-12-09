export const TRIP_AVAILABILITY_GRID_COPY = {
  instructions: "Tap or drag to mark the dates you're free.",
  legendAllOthers: "everyone else free",
  legendMine: "you're free",
  legendSomeOthers: "some others free",
  loadingText: "Loading availability…",
  toggleCellLabel: (label: string) => `Toggle availability for ${label}`,
} as const;
