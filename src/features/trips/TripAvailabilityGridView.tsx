"use client";

import { useRef } from "react";
import { toDateKey } from "@/lib/dates";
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
  onDragEnd: () => void;
  onDragCancel: () => void;
}

function DateCell({
  date,
  isMine,
  heat,
  onDragStart,
  onDragEnter,
  onDragEnd,
  onDragCancel,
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
        e.preventDefault();
        // Touch pointers are implicitly captured by the first cell; release
        // it so dragging a finger across other cells fires pointerenter.
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        onDragStart(key);
      }}
      onPointerEnter={() => {
        onDragEnter(key);
      }}
      onPointerUp={() => {
        onDragEnd();
      }}
      onPointerCancel={() => {
        onDragCancel();
      }}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onDragStart(key);
          onDragEnd();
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
  // the range instead of the cells that fired events leaves no gaps.
  const drag = useRef<{ start: number; end: number } | undefined>(undefined);
  const dateKeys = dates.map(toDateKey);

  function handleDragStart(key: string) {
    const index = dateKeys.indexOf(key);
    drag.current = { start: index, end: index };
  }

  function handleDragEnter(key: string) {
    if (drag.current === undefined) return;
    drag.current = { ...drag.current, end: dateKeys.indexOf(key) };
  }

  function handleDragEnd() {
    if (drag.current === undefined) return;
    const { start, end } = drag.current;
    drag.current = undefined;
    // The date the drag started on goes first: it decides mark or clear.
    onToggleDates(
      start <= end
        ? dateKeys.slice(start, end + 1)
        : dateKeys.slice(end, start + 1).reverse(),
    );
  }

  function handleDragCancel() {
    drag.current = undefined;
  }

  return (
    <div
      className="flex flex-col gap-4"
      onPointerUp={handleDragEnd}
      onPointerLeave={handleDragEnd}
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
                  isMine={myAvailableDates.has(key)}
                  heat={heatLabel(count, otherMemberCount)}
                  onDragStart={handleDragStart}
                  onDragEnter={handleDragEnter}
                  onDragEnd={handleDragEnd}
                  onDragCancel={handleDragCancel}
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
