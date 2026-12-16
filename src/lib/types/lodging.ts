export enum LodgingStatus {
  NeedLodging = "need_lodging",
  SecuredCapacity = "secured_capacity",
  SecuredPrivate = "secured_private",
  SharingWith = "sharing_with",
}

export interface LodgingRecord {
  uid: string;
  stopId: string;
  status: LodgingStatus;
  guestCount?: number;
  invitedUids?: string[];
  sharingWithUid?: string;
  /**
   * A host's beds not yet taken by guests (their spare beds). Computed on
   * read for the hosts a member sees as offers and for a hosting member's own
   * record; never stored.
   */
  freeBedCount?: number;
  updatedAt: Date;
}
