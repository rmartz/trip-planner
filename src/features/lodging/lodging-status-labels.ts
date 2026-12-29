import { LodgingStatus } from "@/lib/types/lodging";
import type { SelfLodgingStatus } from "@/lib/trips/lodging";
import { LODGING_STATUS_CARD_COPY } from "./LodgingStatusCardView.copy";

const COPY = LODGING_STATUS_CARD_COPY;

/** The status card's label for each status a member picks for themselves. */
export const OPTION_LABELS: Record<SelfLodgingStatus, string> = {
  [LodgingStatus.NeedLodging]: COPY.needLodgingLabel,
  [LodgingStatus.SecuredCapacity]: COPY.securedCapacityLabel,
  [LodgingStatus.SecuredPrivate]: COPY.securedPrivateLabel,
};

/** The status card's one-line summary of a member's lodging. */
export function describeStatus(
  status: LodgingStatus | undefined,
  guestCount: number | undefined,
  spareBedCount: number | undefined,
  sharingWithName: string | undefined,
): string {
  if (status === undefined) return COPY.noStatus;
  if (status === LodgingStatus.SharingWith) {
    return COPY.sharingWithLabel(sharingWithName ?? "");
  }
  if (status === LodgingStatus.SecuredCapacity) {
    return COPY.hostingSummary(
      guestCount ?? 0,
      spareBedCount ?? guestCount ?? 0,
    );
  }
  return OPTION_LABELS[status];
}
