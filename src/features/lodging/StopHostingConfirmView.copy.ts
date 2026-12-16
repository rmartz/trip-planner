function listNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`;
}

export const STOP_HOSTING_CONFIRM_COPY = {
  cancelButton: "Keep hosting",
  confirmButton: "Stop hosting",
  guestsReleased: (names: string[]) =>
    `${listNames(names)} ${names.length === 1 ? "is" : "are"} staying with you and will need a place again.`,
  invitesWithdrawn: (names: string[]) =>
    `Your invitation${names.length === 1 ? "" : "s"} to ${listNames(names)} will be withdrawn.`,
  notified: "They'll be told you're no longer hosting.",
  title: "Stop hosting?",
} as const;
