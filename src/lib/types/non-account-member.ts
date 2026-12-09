export interface NonAccountMember {
  nonAccountMemberId: string;
  tripId: string;
  name: string;
  proxiedBy: string;
  proxiedByName: string;
  claimToken: string;
  claimedBy: string | undefined;
  /** First day at the destination ("YYYY-MM-DD"); absent means the trip's start. */
  arrivalDate?: string;
  /** Last day at the destination ("YYYY-MM-DD"); absent means the trip's end. */
  departureDate?: string;
}
