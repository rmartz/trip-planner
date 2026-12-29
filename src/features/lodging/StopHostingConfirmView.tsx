"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { STOP_HOSTING_CONFIRM_COPY } from "./StopHostingConfirmView.copy";

const COPY = STOP_HOSTING_CONFIRM_COPY;

export interface StopHostingConfirmViewProps {
  /** Guests who accepted and are staying with the host. */
  guestNames: string[];
  /** Members invited who haven't accepted yet. */
  invitedNames: string[];
  onCancel: () => void;
  onConfirm: () => void;
}

/** One warning before a host stops hosting, covering their guests and pending invitations. */
export function StopHostingConfirmView({
  guestNames,
  invitedNames,
  onCancel,
  onConfirm,
}: StopHostingConfirmViewProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);
  return (
    <div
      role="alertdialog"
      aria-label={COPY.title}
      className="flex flex-col gap-3 rounded-lg border bg-background p-3 shadow-md"
    >
      <h4 className="text-sm font-semibold">{COPY.title}</h4>
      {guestNames.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {COPY.guestsReleased(guestNames)}
        </p>
      )}
      {invitedNames.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {COPY.invitesWithdrawn(invitedNames)}
        </p>
      )}
      {(guestNames.length > 0 || invitedNames.length > 0) && (
        <p className="text-sm text-muted-foreground">{COPY.notified}</p>
      )}
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={onConfirm}>
          {COPY.confirmButton}
        </Button>
        <Button
          ref={cancelRef}
          type="button"
          size="sm"
          variant="outline"
          onClick={onCancel}
        >
          {COPY.cancelButton}
        </Button>
      </div>
    </div>
  );
}
