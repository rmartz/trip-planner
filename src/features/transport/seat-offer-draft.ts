/**
 * A driver's unsaved seat-offer edits. `base` is the offer list the edits
 * started from, captured on the first toggle so later refetches can't shift
 * it; the server applies only the difference between `base` and `selected`.
 */
export interface SeatOfferDraft {
  base: string[];
  selected: ReadonlySet<string>;
}

/** Toggles one member, starting a draft from the server's list if needed. */
export function toggleSeatOfferDraft(
  draft: SeatOfferDraft | undefined,
  serverOfferedUids: string[],
  uid: string,
): SeatOfferDraft {
  const current = draft ?? {
    base: serverOfferedUids,
    selected: new Set(serverOfferedUids),
  };
  const selected = new Set(current.selected);
  if (selected.has(uid)) {
    selected.delete(uid);
  } else {
    selected.add(uid);
  }
  return { base: current.base, selected };
}
