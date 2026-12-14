"use client";

import { Button } from "@/components/ui/button";
import { MemberStayEditor } from "@/features/trips";
import type { MemberStay, TripDayRange } from "@/lib/trips/stay";
import type { NonAccountMember } from "@/lib/types/non-account-member";
import { TripRole } from "@/lib/types/trip";
import { MEMBERS_PAGE_COPY } from "./MembersPageView.copy";

export interface NonAccountMemberRowProps {
  member: NonAccountMember;
  currentUserRole: TripRole;
  /** The trip's days; the stay line is hidden until it is known. */
  stayRange: TripDayRange | undefined;
  onSaveStay: (memberId: string, stay: MemberStay) => Promise<void>;
}

export function NonAccountMemberRow({
  member,
  currentUserRole,
  stayRange,
  onSaveStay,
}: NonAccountMemberRowProps) {
  const claimUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/m/${member.claimToken}`
      : `/m/${member.claimToken}`;
  const isPlanner = currentUserRole === TripRole.Planner;

  return (
    <div className="flex flex-col rounded-lg border border-dashed border-zinc-300 p-3 dark:border-zinc-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dashed border-zinc-400 text-sm text-zinc-400">
            ?
          </div>
          <div>
            <span className="text-sm font-medium">{member.name}</span>
            <span className="ml-1 text-xs text-zinc-500">
              ({MEMBERS_PAGE_COPY.proxiedBySuffix} {member.proxiedByName})
            </span>
            <p className="text-xs text-zinc-400">
              {member.claimedBy
                ? `${MEMBERS_PAGE_COPY.linkedLabel} → ${member.claimedBy}`
                : MEMBERS_PAGE_COPY.claimPending}
            </p>
          </div>
        </div>
        {isPlanner && (
          <Button
            variant="ghost"
            size="sm"
            className="max-sm:ml-8"
            onClick={() => {
              void navigator.clipboard.writeText(claimUrl);
            }}
          >
            {MEMBERS_PAGE_COPY.claimLinkLabel}
          </Button>
        )}
      </div>
      {stayRange !== undefined && (
        <div className="pl-11">
          <MemberStayEditor
            memberId={member.nonAccountMemberId}
            range={stayRange}
            stay={member}
            canEdit={isPlanner}
            onSave={(stay) => onSaveStay(member.nonAccountMemberId, stay)}
          />
        </div>
      )}
    </div>
  );
}
