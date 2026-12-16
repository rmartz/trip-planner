export const LEAVE_SEAT_CONFIRM_COPY = {
  body: (driver: string) =>
    `This frees your seat and tells ${driver} you're no longer riding with them. You'll need a new offer to ride with them again.`,
  cancelButton: "Keep my seat",
  confirmButton: "Leave the car",
  title: (driver: string) => `Leave ${driver}'s car?`,
} as const;
