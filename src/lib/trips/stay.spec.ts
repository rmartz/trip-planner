import { describe, expect, it } from "vitest";
import { countStayNights, resolveStay, validateStay } from "./stay";

const RANGE = { startDate: "2027-06-10", endDate: "2027-06-15" };

describe("resolveStay", () => {
  it("fills absent dates from the trip range", () => {
    expect(resolveStay({ departureDate: "2027-06-12" }, RANGE)).toEqual({
      arrivalDate: "2027-06-10",
      departureDate: "2027-06-12",
    });
  });
});

describe("countStayNights", () => {
  it("ignores stored dates that fall outside the trip", () => {
    expect(
      countStayNights(
        { arrivalDate: "2020-01-01", departureDate: "2099-01-01" },
        RANGE,
      ),
    ).toBe(5);
  });

  it("counts the whole trip when no dates are set", () => {
    expect(countStayNights({}, RANGE)).toBe(5);
  });

  it("counts nights between arrival and departure", () => {
    expect(
      countStayNights(
        { arrivalDate: "2027-06-11", departureDate: "2027-06-13" },
        RANGE,
      ),
    ).toBe(2);
  });

  it("counts from arrival to the trip end when only arrival is set", () => {
    expect(countStayNights({ arrivalDate: "2027-06-14" }, RANGE)).toBe(1);
  });

  it("counts zero nights for a same-day visit", () => {
    expect(
      countStayNights(
        { arrivalDate: "2027-06-12", departureDate: "2027-06-12" },
        RANGE,
      ),
    ).toBe(0);
  });

  it("counts across a month boundary", () => {
    expect(
      countStayNights(
        {},
        {
          startDate: "2027-01-30",
          endDate: "2027-02-02",
        },
      ),
    ).toBe(3);
  });
});

describe("validateStay", () => {
  it("accepts an empty stay", () => {
    expect(validateStay({}, RANGE)).toBeUndefined();
  });

  it("accepts dates within the trip", () => {
    expect(
      validateStay(
        { arrivalDate: "2027-06-10", departureDate: "2027-06-15" },
        RANGE,
      ),
    ).toBeUndefined();
  });

  it("rejects a malformed date", () => {
    expect(validateStay({ arrivalDate: "June 11" }, RANGE)).toBe(
      "invalid_date",
    );
  });

  it("rejects a date that is not a real calendar day", () => {
    expect(validateStay({ departureDate: "2027-06-31" }, RANGE)).toBe(
      "invalid_date",
    );
  });

  it("rejects an arrival before the trip starts", () => {
    expect(validateStay({ arrivalDate: "2027-06-09" }, RANGE)).toBe(
      "outside_trip",
    );
  });

  it("rejects a departure after the trip ends", () => {
    expect(validateStay({ departureDate: "2027-06-16" }, RANGE)).toBe(
      "outside_trip",
    );
  });

  it("rejects a departure before the arrival", () => {
    expect(
      validateStay(
        { arrivalDate: "2027-06-13", departureDate: "2027-06-12" },
        RANGE,
      ),
    ).toBe("departure_before_arrival");
  });
});
