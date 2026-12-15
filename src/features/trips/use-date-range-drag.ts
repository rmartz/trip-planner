"use client";

import { type PointerEvent, useRef, useState } from "react";
import { dateKeyRange, paintAvailableDates } from "./availability";

interface DateDrag {
  /** The finger or mouse that owns the drag; events from others are ignored. */
  pointerId: number;
  startKey: string;
  endKey: string;
}

interface DragPreview {
  startKey: string;
  endKey: string;
  /** Once released, the saved dates (joined) that the drag was painted over. */
  releasedOver?: string;
}

interface UseDateRangeDragOptions {
  /** Every selectable date key, in order. */
  dateKeys: string[];
  /** The dates saved so far, which a drag paints over. */
  savedDates: ReadonlySet<string>;
  /** Called on release with the dragged range, starting date first. */
  onDragEnd: (dateKeys: string[]) => void;
}

/** Selects a range of dates by tap or drag, previewing the painted result. */
export function useDateRangeDrag({
  dateKeys,
  savedDates,
  onDragEnd,
}: UseDateRangeDragOptions) {
  // A drag covers every date between the cell it started on and the latest one
  // it reached. Pointer events are sampled, so a fast drag skips cells; using
  // the range instead of the cells that fired events leaves no gaps. The ref is
  // what gets saved; the state mirrors it to preview the result while dragging.
  const drag = useRef<DateDrag | undefined>(undefined);
  const [preview, setPreview] = useState<DragPreview | undefined>(undefined);
  const savedKey = [...savedDates].sort().join();

  // After release the preview stays until the saved dates change, or the old
  // dates would flash back while the update is on its way.
  if (
    preview?.releasedOver !== undefined &&
    preview.releasedOver !== savedKey
  ) {
    setPreview(undefined);
  }

  const shownDates =
    preview === undefined
      ? savedDates
      : new Set(
          paintAvailableDates(
            savedDates,
            dateKeyRange(dateKeys, preview.startKey, preview.endKey),
          ),
        );

  function setDrag(next: DateDrag | undefined) {
    drag.current = next;
    setPreview(next);
  }

  function handleDragStart(key: string, e: PointerEvent) {
    // Ctrl+click opens the context menu on macOS, like a right-click.
    if (e.button !== 0 || e.ctrlKey || !e.isPrimary) return;
    setDrag({ startKey: key, endKey: key, pointerId: e.pointerId });
  }

  function handleDragEnter(key: string, e: PointerEvent) {
    if (drag.current?.pointerId !== e.pointerId) return;
    // No button held means the release was missed, e.g. taken by a menu.
    setDrag(e.buttons === 0 ? undefined : { ...drag.current, endKey: key });
  }

  function handleDragEnd(e: PointerEvent) {
    if (drag.current?.pointerId !== e.pointerId) return;
    const { startKey, endKey } = drag.current;
    const keys = dateKeyRange(dateKeys, startKey, endKey);
    drag.current = undefined;
    setPreview({ startKey, endKey, releasedOver: savedKey });
    if (keys.length > 0) onDragEnd(keys);
  }

  function handleDragCancel(e: PointerEvent) {
    if (drag.current?.pointerId === e.pointerId) setDrag(undefined);
  }

  return {
    containerProps: {
      onPointerCancel: handleDragCancel,
      onPointerLeave: (e: PointerEvent) => {
        if (e.buttons === 0) handleDragCancel(e);
        else handleDragEnd(e);
      },
      onPointerUp: handleDragEnd,
    },
    handleDragEnter,
    handleDragStart,
    /** The dates to show as marked: the preview, or the saved dates. */
    shownDates,
  };
}
