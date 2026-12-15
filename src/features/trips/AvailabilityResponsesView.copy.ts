export const AVAILABILITY_RESPONSES_COPY = {
  allResponded: "Everyone has responded.",
  respondedSummary: (responded: number, total: number) =>
    `${String(responded)} of ${String(total)} members have responded.`,
  unnamedMember: "Unnamed member",
  waitingOnPrefix: "Waiting on: ",
} as const;
