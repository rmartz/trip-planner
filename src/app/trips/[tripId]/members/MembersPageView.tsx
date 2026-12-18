"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TripRole } from "@/lib/types/trip";
import type { TripMember } from "@/lib/types/trip";
import type { NonAccountMember } from "@/lib/types/non-account-member";
import type { MemberStay, TripDayRange } from "@/lib/trips/stay";
import { InviteLinkCard } from "@/features/trips";
import { AccountMemberRow } from "./AccountMemberRow";
import { NonAccountMemberRow } from "./NonAccountMemberRow";
import { MEMBERS_PAGE_COPY } from "./MembersPageView.copy";

interface AddNonAccountMemberFormProps {
  onSubmit: (name: string) => void;
}

function AddNonAccountMemberForm({ onSubmit }: AddNonAccountMemberFormProps) {
  const [name, setName] = useState("");

  return (
    <div className="flex gap-2">
      <Input
        className="flex-1"
        placeholder={MEMBERS_PAGE_COPY.addMemberPlaceholder}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
        }}
      />
      <Button
        onClick={() => {
          if (name.trim()) {
            onSubmit(name.trim());
            setName("");
          }
        }}
      >
        {MEMBERS_PAGE_COPY.addMemberSubmit}
      </Button>
    </div>
  );
}

export interface MembersPageViewProps {
  inviteToken: string;
  currentUserRole: TripRole;
  currentUserUid: string | undefined;
  /** The trip's days, for arrival/departure dates; undefined while loading. */
  stayRange: TripDayRange | undefined;
  accountMembers: TripMember[];
  nonAccountMembers: NonAccountMember[];
  isLoading: boolean;
  isError: boolean;
  isRegeneratingInvite: boolean;
  onPromote: (uid: string) => void;
  onRemove: (uid: string) => void;
  onAddNonAccountMember: (name: string) => void;
  onRegenInvite: () => void;
  onSaveStay: (memberId: string, stay: MemberStay) => Promise<void>;
}

export function MembersPageView({
  inviteToken,
  currentUserRole,
  currentUserUid,
  stayRange,
  accountMembers,
  nonAccountMembers,
  isLoading,
  isError,
  isRegeneratingInvite,
  onPromote,
  onRemove,
  onAddNonAccountMember,
  onRegenInvite,
  onSaveStay,
}: MembersPageViewProps) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-lg font-semibold">{MEMBERS_PAGE_COPY.title}</h1>
      {isLoading ? (
        <p className="text-zinc-500 dark:text-zinc-400">
          {MEMBERS_PAGE_COPY.loadingText}
        </p>
      ) : isError ? (
        <p className="text-red-500 dark:text-red-400">
          {MEMBERS_PAGE_COPY.errorText}
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          {currentUserRole === TripRole.Planner && (
            <InviteLinkCard
              inviteToken={inviteToken}
              onRegen={onRegenInvite}
              isRegenerating={isRegeneratingInvite}
            />
          )}
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">
              {MEMBERS_PAGE_COPY.accountMembersHeading} ·{" "}
              {accountMembers.length}
            </h2>
            {accountMembers.length === 0 ? (
              <p className="text-sm text-zinc-400">
                {MEMBERS_PAGE_COPY.emptyAccountMembers}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {accountMembers.map((member) => (
                  <AccountMemberRow
                    key={member.uid}
                    member={member}
                    currentUserRole={currentUserRole}
                    stayRange={stayRange}
                    isCurrentUser={member.uid === currentUserUid}
                    onPromote={onPromote}
                    onRemove={onRemove}
                    onSaveStay={onSaveStay}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">
              {MEMBERS_PAGE_COPY.nonAccountMembersHeading} ·{" "}
              {nonAccountMembers.length}
            </h2>
            {nonAccountMembers.length === 0 ? (
              <p className="text-sm text-zinc-400">
                {MEMBERS_PAGE_COPY.emptyNonAccountMembers}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {nonAccountMembers.map((member) => (
                  <NonAccountMemberRow
                    key={member.nonAccountMemberId}
                    member={member}
                    currentUserRole={currentUserRole}
                    stayRange={stayRange}
                    onSaveStay={onSaveStay}
                  />
                ))}
              </div>
            )}
            {currentUserRole === TripRole.Planner && (
              <div className="mt-2 flex flex-col gap-2">
                <Button variant="ghost" size="sm" className="self-start">
                  {MEMBERS_PAGE_COPY.addMemberButton}
                </Button>
                <AddNonAccountMemberForm onSubmit={onAddNonAccountMember} />
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
