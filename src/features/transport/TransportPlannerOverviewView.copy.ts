import type { TransportDirection } from "@/lib/types/transportation";

export const TRANSPORT_PLANNER_OVERVIEW_COPY = {
  demandCardTitle: "Demand",
  demandDriving: "Driving",
  demandHaveOwn: "Own way",
  demandNeedRide: "Need ride",
  demandNoReply: "No reply",
  demandRiding: "Riding along",
  directionHeadings: {
    home: "Heading home",
    there: "Getting there",
  } satisfies Record<TransportDirection, string>,
  driverLine: (driverName: string, routeName: string) =>
    routeName === "" ? driverName : `${driverName} · ${routeName}`,
  gapPill: (gap: number) => `${String(gap)} short`,
  heading: "Transportation",
  headingSubtext: "Rides there and home: who needs one and who has seats",
  noDriversText: "No one is offering seats yet.",
  nonAccountMembersTitle: "Non-account members making their own way",
  offeredLabel: (count: number) => `offered to ${String(count)}`,
  okPill: "Covered",
  seatsLeftLabel: (left: number, total: number) =>
    `${String(left)} of ${String(total)} seats free`,
  sortedOwnTransportLabel: "Sorted own transportation",
  supplyCardTitle: "Seats",
} as const;
