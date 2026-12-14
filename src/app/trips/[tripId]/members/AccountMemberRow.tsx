"use client";

import { Button } from "@/components/ui/button";
import { MemberStayEditor } from "@/features/trips";
import type { MemberStay, TripDayRange } from "@/lib/trips/stay";
import { TripRole } from "@/lib/types/trip";
import type { TripMember } from "@/lib/types/trip";
import { MEMBERS_PAGE_COPY } from "./MembersPageView.copy";

export interface AccountMemberRowProps {
  member: TripMember;
  currentUserRole: TripRole;
  /** The trip's days; the stay line is hidden until it is known. */
  stayRange: TripDayRange | undefined;
  isCurrentUser?: boolean;
  onPromote: (uid: string) => void;
  onRemove: (uid: string) => void;
  onSaveStay: (memberId: string, stay: MemberStay) => Promise<void>;
}

export function AccountMemberRow({
  member,
  currentUserRole,
  stayRange,
  isCurrentUser = false,
  onPromote,
  onRemove,
  onSaveStay,
}: AccountMemberRowProps) {
  const roleLabel =
    member.role === TripRole.Planner
      ? MEMBERS_PAGE_COPY.rolePlanner
      : MEMBERS_PAGE_COPY.roleGuest;
  const displayLabel = member.displayName ?? member.uid;

  return (
    <div className="flex flex-col rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-sm font-medium dark:bg-zinc-700">
            {displayLabel.charAt(0).toUpperCase()}
          </div>
          <div>
            <span className="text-sm font-medium">{displayLabel}</span>
            <span className="ml-2 text-xs text-zinc-500">{roleLabel}</span>
          </div>
        </div>
        {currentUserRole === TripRole.Planner &&
          member.role === TripRole.Guest && (
            <div className="flex gap-2 max-sm:pl-8">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onPromote(member.uid);
                }}
              >
                {MEMBERS_PAGE_COPY.promoteTo}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  onRemove(member.uid);
                }}
              >
                {MEMBERS_PAGE_COPY.removeGuest}
              </Button>
            </div>
          )}
      </div>
      {stayRange !== undefined && (
        <div className="pl-11">
          <MemberStayEditor
            memberId={member.uid}
            range={stayRange}
            stay={member}
            canEdit={isCurrentUser}
            onSave={(stay) => onSaveStay(member.uid, stay)}
          />
        </div>
      )}
    </div>
  );
}
