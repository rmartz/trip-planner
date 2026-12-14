"use client";

import { useRef, useState } from "react";
import { toDateKey } from "@/lib/dates";
import { dateKeyRange, paintAvailableDates } from "./availability";
import { TRIP_AVAILABILITY_GRID_COPY } from "./TripAvailabilityGridView.copy";

/** Short day label: "Jun 10". */
function toShortLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Heat level label for data attribute and styling. */
function heatLabel(count: number, total: number): "all" | "some" | "none" {
  if (total === 0 || count === 0) return "none";
  if (count >= total) return "all";
  return "some";
}

const HEAT_CLASSES: Record<"all" | "some" | "none", string> = {
  all: "bg-emerald-500 dark:bg-emerald-400",
  some: "bg-emerald-200 dark:bg-emerald-700",
  none: "bg-zinc-100 dark:bg-zinc-800",
};

const LEGEND_ITEMS = [
  { swatch: "bg-blue-500", label: TRIP_AVAILABILITY_GRID_COPY.legendMine },
  {
    swatch: "bg-emerald-500 dark:bg-emerald-400",
    label: TRIP_AVAILABILITY_GRID_COPY.legendAllOthers,
  },
  {
    swatch: "bg-emerald-200 dark:bg-emerald-700",
    label: TRIP_AVAILABILITY_GRID_COPY.legendSomeOthers,
  },
] as const;

/** Your own selection replaces the group heat so it reads at a glance. */
const MINE_CLASSES =
  "bg-blue-500 ring-2 ring-blue-300 ring-inset dark:bg-blue-500 dark:ring-blue-300";

interface DateCellProps {
  date: Date;
  isMine: boolean;
  heat: "all" | "some" | "none";
  onDragStart: (key: string) => void;
  onDragEnter: (key: string) => void;
  onDragCancel: () => void;
  onKeyToggle: (key: string) => void;
}

function DateCell({
  date,
  isMine,
  heat,
  onDragStart,
  onDragEnter,
  onDragCancel,
  onKeyToggle,
}: DateCellProps) {
  const key = toDateKey(date);
  const label = toShortLabel(date);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={TRIP_AVAILABILITY_GRID_COPY.toggleCellLabel(label)}
      aria-pressed={isMine}
      data-testid={`avail-input-cell-${key}`}
      data-mine={isMine ? "true" : "false"}
      data-heat={heat}
      className="flex touch-none select-none flex-col items-center gap-0.5"
      onPointerDown={(e) => {
        // Only the main button or first finger paints dates.
        if (e.button !== 0 || !e.isPrimary) return;
        e.preventDefault();
        // Touch pointers are implicitly captured by the first cell; release
        // it so dragging a finger across other cells fires pointerenter.
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        onDragStart(key);
      }}
      onPointerEnter={(e) => {
        // No button held means the release was missed, e.g. taken by a menu.
        if (e.buttons === 0) onDragCancel();
        else onDragEnter(key);
      }}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onKeyToggle(key);
        }
      }}
    >
      <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
        {label}
      </span>
      <div
        className={[
          "h-10 w-10 cursor-pointer rounded-sm",
          isMine ? MINE_CLASSES : HEAT_CLASSES[heat],
        ].join(" ")}
      />
    </div>
  );
}

interface DateDrag {
  startKey: string;
  endKey: string;
}

export interface TripAvailabilityGridViewProps {
  /** Ordered list of dates to display in the grid. */
  dates: Date[];
  /** The current user's selected available dates (YYYY-MM-DD keys). */
  myAvailableDates: ReadonlySet<string>;
  /** Map of YYYY-MM-DD → number of *other* members available on that date. */
  otherMemberCountByDate: Record<string, number>;
  /** Number of other trip members who can respond (excludes the viewer). */
  otherMemberCount: number;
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
  otherMemberCountByDate,
  otherMemberCount,
  isLoading,
  onToggleDates,
}: TripAvailabilityGridViewProps) {
  // A drag covers every date between the cell it started on and the latest one
  // it reached. Pointer events are sampled, so a fast drag skips cells; using
  // the range instead of the cells that fired events leaves no gaps. The ref is
  // what gets saved; the state mirrors it to preview the result while dragging.
  const drag = useRef<DateDrag | undefined>(undefined);
  const [preview, setPreview] = useState<DateDrag | undefined>(undefined);
  const dateKeys = dates.map(toDateKey);
  const shownDates =
    preview === undefined
      ? myAvailableDates
      : new Set(
          paintAvailableDates(
            myAvailableDates,
            dateKeyRange(dateKeys, preview.startKey, preview.endKey),
          ),
        );

  function setDrag(next: DateDrag | undefined) {
    drag.current = next;
    setPreview(next);
  }

  function handleDragStart(key: string) {
    setDrag({ startKey: key, endKey: key });
  }

  function handleDragEnter(key: string) {
    if (drag.current === undefined) return;
    setDrag({ startKey: drag.current.startKey, endKey: key });
  }

  function handleDragEnd() {
    if (drag.current === undefined) return;
    const { startKey, endKey } = drag.current;
    setDrag(undefined);
    const keys = dateKeyRange(dateKeys, startKey, endKey);
    if (keys.length > 0) onToggleDates(keys);
  }

  function handleDragCancel() {
    setDrag(undefined);
  }

  return (
    <div
      className="flex flex-col gap-4"
      onPointerUp={handleDragEnd}
      onPointerLeave={(e) => {
        if (e.buttons === 0) handleDragCancel();
        else handleDragEnd();
      }}
      onPointerCancel={handleDragCancel}
    >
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
              const count = otherMemberCountByDate[key] ?? 0;
              return (
                <DateCell
                  key={key}
                  date={date}
                  isMine={shownDates.has(key)}
                  heat={heatLabel(count, otherMemberCount)}
                  onDragStart={handleDragStart}
                  onDragEnter={handleDragEnter}
                  onDragCancel={handleDragCancel}
                  onKeyToggle={(toggledKey) => {
                    onToggleDates([toggledKey]);
                  }}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4">
            {LEGEND_ITEMS.map(({ swatch, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className={`h-3 w-3 rounded-sm ${swatch}`} />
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
