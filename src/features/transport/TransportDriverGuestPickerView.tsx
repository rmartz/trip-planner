"use client";

import { Button } from "@/components/ui/button";
import { TRANSPORT_DRIVER_GUEST_PICKER_COPY } from "./TransportDriverGuestPickerView.copy";

const COPY = TRANSPORT_DRIVER_GUEST_PICKER_COPY;

export interface TransportGuestCandidate {
  displayName: string;
  uid: string;
}

export interface TransportDriverGuestPickerViewProps {
  guests: TransportGuestCandidate[];
  isSubmitting: boolean;
  onSave: () => void;
  onToggleGuest: (uid: string) => void;
  /** The server's reason the last save failed, shown until the next save. */
  saveError?: string;
  selectedUids: ReadonlySet<string>;
}

export function TransportDriverGuestPickerView({
  guests,
  isSubmitting,
  onSave,
  onToggleGuest,
  saveError,
  selectedUids,
}: TransportDriverGuestPickerViewProps) {
  return (
    <div className="flex flex-col gap-4 p-4">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-lg font-semibold">{COPY.heading}</h2>
        <p className="text-xs text-muted-foreground">{COPY.headingSubtext}</p>
      </header>

      {guests.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {COPY.noGuestsText}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {guests.map((guest) => (
            <li key={guest.uid}>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedUids.has(guest.uid)}
                  disabled={isSubmitting}
                  onChange={() => {
                    onToggleGuest(guest.uid);
                  }}
                />
                {guest.displayName}
              </label>
            </li>
          ))}
        </ul>
      )}

      {saveError !== undefined && (
        <p role="alert" className="text-sm text-destructive">
          {saveError}
        </p>
      )}

      <Button type="button" disabled={isSubmitting} onClick={onSave}>
        {COPY.saveButton}
      </Button>
    </div>
  );
}
