import { describe, expect, it } from "vitest";
import { firebaseToMemberStay, memberStayToFirebase } from "./member-stay";

describe("firebaseToMemberStay", () => {
  it("reads arrival and departure date keys", () => {
    expect(
      firebaseToMemberStay({
        arrivalDate: "2027-06-11",
        departureDate: "2027-06-13",
      }),
    ).toEqual({ arrivalDate: "2027-06-11", departureDate: "2027-06-13" });
  });

  it("returns no dates when absent", () => {
    expect(firebaseToMemberStay({})).toEqual({});
  });

  it("drops a malformed date", () => {
    expect(firebaseToMemberStay({ arrivalDate: 20270611 })).toEqual({});
  });
});

describe("memberStayToFirebase", () => {
  it("writes set dates", () => {
    expect(memberStayToFirebase({ arrivalDate: "2027-06-11" })).toEqual({
      arrivalDate: "2027-06-11",
    });
  });

  it("omits absent dates instead of writing undefined", () => {
    expect(Object.keys(memberStayToFirebase({}))).toEqual([]);
  });
});
