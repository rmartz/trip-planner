import { TripRole } from "@/lib/types/trip";

export const DEBUG_USER_MENU_COPY = {
  endpointRefused: (status: number) =>
    `the server refused to sign in a test user (${String(status)})`,
  errorPrefix: "Could not switch user: ",
  loading: "Viewing as…",
  menuLabel: "Test users (role on the sample trip)",
  roles: {
    [TripRole.Guest]: "Guest",
    [TripRole.Planner]: "Planner",
  },
  signedOut: "Signed out",
  switchingTo: (name: string) => `Switching to ${name}…`,
  unknownUser: "another user",
  viewingAs: (name: string) => `Viewing as ${name}`,
} as const;
