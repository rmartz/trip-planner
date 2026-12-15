export const LODGING_ACTIONS_COPY = {
  requestFailed: (status: number) => `Request failed (${String(status)})`,
} as const;
