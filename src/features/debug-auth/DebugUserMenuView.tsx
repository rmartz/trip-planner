"use client";

import { ChevronUpIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { TestProfile } from "@/lib/debug-auth/test-profiles";
import { DEBUG_USER_MENU_COPY } from "./DebugUserMenuView.copy";

interface DebugUserMenuCurrentUser {
  uid: string;
  email: string | null;
}

export interface DebugUserMenuViewProps {
  profiles: readonly TestProfile[];
  /** The signed-in user, who may not be a test user; undefined when signed out. */
  currentUser?: DebugUserMenuCurrentUser;
  loading?: boolean;
  pendingUid?: string;
  error?: string;
  onSelect: (uid: string) => void;
}

function triggerLabel({
  profiles,
  currentUser,
  loading,
  pendingUid,
}: DebugUserMenuViewProps): string {
  const nameOf = (uid: string) =>
    profiles.find((profile) => profile.uid === uid)?.displayName;

  if (pendingUid !== undefined) {
    return DEBUG_USER_MENU_COPY.switchingTo(nameOf(pendingUid) ?? pendingUid);
  }
  if (loading) return DEBUG_USER_MENU_COPY.loading;
  if (currentUser === undefined) return DEBUG_USER_MENU_COPY.signedOut;
  return DEBUG_USER_MENU_COPY.viewingAs(
    nameOf(currentUser.uid) ??
      currentUser.email ??
      DEBUG_USER_MENU_COPY.unknownUser,
  );
}

// Colors are explicit rather than theme tokens, so the menu stands out from the
// product UI and stays legible in light and dark mode.
export function DebugUserMenuView(props: DebugUserMenuViewProps) {
  const {
    profiles,
    currentUser,
    loading = false,
    pendingUid,
    error,
    onSelect,
  } = props;

  return (
    <>
      {/* Room to scroll the page's last controls clear of the floating menu. */}
      <div aria-hidden className="h-14 shrink-0" />
      <div className="fixed right-3 bottom-3 z-40 flex max-w-[calc(100vw-1.5rem)] flex-col items-end gap-2">
        {error !== undefined && (
          <p
            role="alert"
            className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 shadow-md"
          >
            {DEBUG_USER_MENU_COPY.errorPrefix}
            {error}
          </p>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={loading || pendingUid !== undefined}
            render={
              <Button
                variant="outline"
                className="max-w-full rounded-full border-dashed border-amber-500 bg-amber-50 text-amber-900 shadow-md hover:bg-amber-100 hover:text-amber-900 aria-expanded:bg-amber-100 aria-expanded:text-amber-900"
              />
            }
          >
            <span className="truncate">{triggerLabel(props)}</span>
            <ChevronUpIcon aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="end"
            className="w-64 border border-amber-500 bg-amber-50 text-amber-950"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-amber-900">
                {DEBUG_USER_MENU_COPY.menuLabel}
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={currentUser?.uid ?? ""}
                onValueChange={(uid: string) => {
                  onSelect(uid);
                }}
              >
                {profiles.map((profile) => (
                  <DropdownMenuRadioItem
                    key={profile.uid}
                    value={profile.uid}
                    closeOnClick
                    className="py-2 focus:bg-amber-200 focus:text-amber-950"
                  >
                    {profile.displayName}
                    <span className="ml-auto text-xs text-amber-900">
                      {DEBUG_USER_MENU_COPY.roles[profile.role]}
                    </span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}
