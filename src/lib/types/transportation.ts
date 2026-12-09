export enum TransportationStatus {
  Driving = "driving",
  DrivingWithSeats = "driving-with-seats",
  FlyingOrOther = "flying-or-other",
  NeedTransportation = "need-transportation",
  RidingWith = "riding-with",
}

/** Transport attaches to the trip with a direction instead of a leg (#679). */
export const TRANSPORT_DIRECTIONS = ["there", "home"] as const;

export type TransportDirection = (typeof TRANSPORT_DIRECTIONS)[number];

export interface TransportationEntry {
  direction: TransportDirection;
  entryId: string;
  uid: string;
  status: TransportationStatus;
  routeName: string;
  offeredToUids?: string[];
  ridingWithUid?: string;
  seatCount?: number;
}

export enum TransportOfferVisibility {
  InviteOnly = "invite_only",
  Public = "public",
}

export interface TransportCarOffer {
  driverName: string;
  inviteeCount?: number;
  routeName: string;
  seatCount: number;
  visibility: TransportOfferVisibility;
}

export interface TransportDemand {
  driving: number;
  /** Making their own way (flying, train, or marked sorted by a Planner). */
  haveOwn: number;
  needRide: number;
  noReply: number;
}
