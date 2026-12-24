import { bookingSlots, DayHours, isOpenAt, localParts, zonedToUtc } from "./time";

const week = (day: Partial<DayHours>): DayHours[] => Array.from({ length: 7 }, () => ({ closed: false, open: "12:00", close: "22:00", ...day }));

describe("restaurant time", () => {
  it("converts local times in winter and summer", () => {
    expect(zonedToUtc("2027-01-10", "18:00", "Europe/London").toISOString()).toBe("2027-01-10T18:00:00.000Z");
    expect(zonedToUtc("2027-07-10", "18:00", "Europe/London").toISOString()).toBe("2027-07-10T17:00:00.000Z");
    expect(zonedToUtc("2027-07-10", "18:00", "America/New_York").toISOString()).toBe("2027-07-10T22:00:00.000Z");
  });

  it("handles both sides of a clock change", () => {
    expect(zonedToUtc("2027-03-28", "00:30", "Europe/London").toISOString()).toBe("2027-03-28T00:30:00.000Z");
    expect(zonedToUtc("2027-03-28", "12:00", "Europe/London").toISOString()).toBe("2027-03-28T11:00:00.000Z");
  });

  it("falls back to UTC for an unknown time zone", () => {
    expect(localParts(new Date("2027-01-10T18:00:00Z"), "Nowhere/Else").time).toBe("18:00");
  });

  it("knows when a restaurant is open", () => {
    const at = (time: string) => new Date(`2027-01-10T${time}:00Z`);
    expect(isOpenAt(at("11:59"), week({}), "UTC")).toBe(false);
    expect(isOpenAt(at("12:00"), week({}), "UTC")).toBe(true);
    expect(isOpenAt(at("22:00"), week({}), "UTC")).toBe(false);
    expect(isOpenAt(at("13:00"), week({ closed: true }), "UTC")).toBe(false);
    expect(isOpenAt(at("03:00"), null, "UTC")).toBe(true);
  });

  it("stays open past midnight", () => {
    const late = week({ open: "18:00", close: "02:00" });
    expect(isOpenAt(new Date("2027-01-11T01:00:00Z"), late, "UTC")).toBe(true);
    expect(isOpenAt(new Date("2027-01-11T03:00:00Z"), late, "UTC")).toBe(false);
  });

  it("offers half-hour slots up to an hour before closing and none in the past", () => {
    const slots = bookingSlots("2027-01-10", week({}), "UTC", new Date("2027-01-10T19:45:00Z"));
    expect(slots.map((slot) => slot.toISOString().slice(11, 16))).toEqual(["20:00", "20:30", "21:00"]);
  });
});
