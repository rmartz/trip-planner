export const DECLINE_ACCEPTED_OFFER_CONFIRM_COPY = {
  body: (host: string) =>
    `You're staying with ${host}. Declining frees your bed and tells ${host} you're no longer staying.`,
  cancelButton: "Keep my place",
  confirmButton: "Decline offer",
  title: "Decline an offer you accepted?",
} as const;
