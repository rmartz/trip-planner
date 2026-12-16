"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { LEAVE_SEAT_CONFIRM_COPY } from "./LeaveSeatConfirmView.copy";

const COPY = LEAVE_SEAT_CONFIRM_COPY;

export interface LeaveSeatConfirmViewProps {
  driverName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function LeaveSeatConfirmView({
  driverName,
  onCancel,
  onConfirm,
}: LeaveSeatConfirmViewProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);
  return (
    <div
      role="alertdialog"
      aria-label={COPY.title(driverName)}
      className="flex flex-col gap-3 rounded-lg border bg-background p-3 shadow-md"
    >
      <h4 className="text-sm font-semibold">{COPY.title(driverName)}</h4>
      <p className="text-sm text-muted-foreground">{COPY.body(driverName)}</p>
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
