export const REMOVE_LEG_CONFIRM_MODAL_COPY = {
  affectedGuestsLabel: "Affected guests",
  bodyNoGuests: "This leg will be archived and can be restored later.",
  bodyWithGuests: (count: number) =>
    `${String(count)} ${count === 1 ? "guest has" : "guests have"} logistics entries for this leg. The leg will be archived and can be restored later.`,
  cancelButton: "Cancel",
  confirmButton: "Remove leg",
  title: "Remove leg?",
} as const;
