export const CANCEL_STAY_CONFIRM_COPY = {
  body: (host: string) =>
    `This frees your bed and tells ${host} you're no longer staying with them.`,
  cancelButton: "Keep my stay",
  confirmButton: "Cancel my stay",
  title: (host: string) => `Cancel your stay with ${host}?`,
} as const;
