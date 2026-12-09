import { describe, expect, it } from "vitest";
import { toggleSeatOfferDraft } from "./seat-offer-draft";

describe("toggleSeatOfferDraft", () => {
  it("starts from the server's offers on the first toggle", () => {
    const draft = toggleSeatOfferDraft(undefined, ["uid-a"], "uid-b");
    expect([...draft.selected].sort()).toEqual(["uid-a", "uid-b"]);
  });

  it("records the server's offers as the base", () => {
    const draft = toggleSeatOfferDraft(undefined, ["uid-a"], "uid-b");
    expect(draft.base).toEqual(["uid-a"]);
  });

  it("keeps the original base when the server's list changes later", () => {
    const first = toggleSeatOfferDraft(undefined, ["uid-a"], "uid-b");
    const second = toggleSeatOfferDraft(first, [], "uid-c");
    expect(second.base).toEqual(["uid-a"]);
  });

  it("unticks a selected member", () => {
    const draft = toggleSeatOfferDraft(undefined, ["uid-a"], "uid-a");
    expect([...draft.selected]).toEqual([]);
  });
});
