"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { DECLINE_ACCEPTED_OFFER_CONFIRM_COPY } from "./DeclineAcceptedOfferConfirmView.copy";

const COPY = DECLINE_ACCEPTED_OFFER_CONFIRM_COPY;

export interface DeclineAcceptedOfferConfirmViewProps {
  hostName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeclineAcceptedOfferConfirmView({
  hostName,
  onCancel,
  onConfirm,
}: DeclineAcceptedOfferConfirmViewProps) {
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
      <p className="text-sm text-muted-foreground">{COPY.body(hostName)}</p>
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
