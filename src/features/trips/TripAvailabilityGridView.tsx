"use client";

import { CheckIcon } from "lucide-react";
import type { PointerEvent } from "react";
import { toDateKey } from "@/lib/dates";
import { TRIP_AVAILABILITY_GRID_COPY } from "./TripAvailabilityGridView.copy";
import { useDateRangeDrag } from "./use-date-range-drag";

/** Short day label: "Jun 10". */
function toShortLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Marked dates also get a check mark and unmarked ones an outline, so the two
// states do not rely on color.
const MARKED_CLASSES = "bg-blue-500 text-white";
const UNMARKED_CLASSES = "border border-zinc-500 dark:border-zinc-400";

const LEGEND_ITEMS = [
  { isMarked: true, label: TRIP_AVAILABILITY_GRID_COPY.legendMarked },
  { isMarked: false, label: TRIP_AVAILABILITY_GRID_COPY.legendUnmarked },
] as const;

interface DateCellProps {
  date: Date;
  isMine: boolean;
  onDragStart: (key: string, event: PointerEvent) => void;
  onDragEnter: (key: string, event: PointerEvent) => void;
  onToggle: (key: string) => void;
}

function DateCell({
  date,
  isMine,
  onDragStart,
  onDragEnter,
  onToggle,
}: DateCellProps) {
  const key = toDateKey(date);
  const label = toShortLabel(date);

  return (
    <button
      type="button"
      aria-label={TRIP_AVAILABILITY_GRID_COPY.toggleCellLabel(label)}
      aria-pressed={isMine}
      data-testid={`avail-input-cell-${key}`}
      data-mine={isMine ? "true" : "false"}
      className="flex touch-none select-none flex-col items-center gap-0.5"
      onPointerDown={(e) => {
        // Touch pointers are implicitly captured by the pressed element, which
        // can be inside the button; release it so dragging a finger across
        // other cells fires pointerenter.
        const pressed = e.target;
        if (
          pressed instanceof Element &&
          pressed.hasPointerCapture(e.pointerId)
        ) {
          pressed.releasePointerCapture(e.pointerId);
        }
        onDragStart(key, e);
      }}
      onPointerEnter={(e) => {
        onDragEnter(key, e);
      }}
      onClick={(e) => {
        // Mouse, touch and pen clicks were already handled as a tap or drag.
        // The keyboard sends detail 0, and a screen reader in Firefox sends
        // detail 1 with no pointer type.
        const isVirtual =
          e.detail === 0 ||
          (e.nativeEvent instanceof PointerEvent &&
            e.nativeEvent.pointerType === "");
        if (isVirtual) onToggle(key);
      }}
    >
      <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
        {label}
      </span>
      <span
        className={[
          "flex h-10 w-10 cursor-pointer items-center justify-center rounded-sm",
          isMine ? MARKED_CLASSES : UNMARKED_CLASSES,
        ].join(" ")}
      >
        {/* Pressing a marked date removes the icon mid-press, so it must not be
            the press target. */}
        {isMine && (
          <CheckIcon aria-hidden className="pointer-events-none size-5" />
        )}
      </span>
    </button>
  );
}

export interface TripAvailabilityGridViewProps {
  /** Ordered list of dates to display in the grid. */
  dates: Date[];
  /** The current user's selected available dates (YYYY-MM-DD keys). */
  myAvailableDates: ReadonlySet<string>;
  isLoading: boolean;
  /**
   * Called with every date key from the start to the end of a tap or drag. The
   * date it started on comes first.
   */
  onToggleDates: (dateKeys: string[]) => void;
}

export function TripAvailabilityGridView({
  dates,
  myAvailableDates,
  isLoading,
  onToggleDates,
}: TripAvailabilityGridViewProps) {
  const { containerProps, handleDragEnter, handleDragStart, shownDates } =
    useDateRangeDrag({
      dateKeys: dates.map(toDateKey),
      savedDates: myAvailableDates,
      onDragEnd: onToggleDates,
    });

  return (
    <div className="flex flex-col gap-4" {...containerProps}>
      {isLoading && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {TRIP_AVAILABILITY_GRID_COPY.loadingText}
        </p>
      )}

      {!isLoading && (
        <>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {TRIP_AVAILABILITY_GRID_COPY.instructions}
          </p>
          <div className="flex flex-wrap gap-2">
            {dates.map((date) => {
              const key = toDateKey(date);
              return (
                <DateCell
                  key={key}
                  date={date}
                  isMine={shownDates.has(key)}
                  onDragStart={handleDragStart}
                  onDragEnter={handleDragEnter}
                  onToggle={(toggledKey) => {
                    onToggleDates([toggledKey]);
                  }}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4">
            {LEGEND_ITEMS.map(({ isMarked, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div
                  className={[
                    "flex h-3 w-3 items-center justify-center rounded-sm",
                    isMarked ? MARKED_CLASSES : UNMARKED_CLASSES,
                  ].join(" ")}
                >
                  {isMarked && <CheckIcon aria-hidden className="size-2.5" />}
                </div>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
