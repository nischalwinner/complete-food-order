import { reservationOverlaps } from "./reservations.service";

describe("reservationOverlaps", () => {
  it("detects overlapping intervals", () => {
    const start = new Date("2027-01-10T18:00:00.000Z");
    const end = new Date("2027-01-10T19:30:00.000Z");
    const existing = new Date("2027-01-10T18:30:00.000Z");

    expect(reservationOverlaps(start, end, existing, 90)).toBe(true);
  });

  it("allows adjacent intervals", () => {
    const start = new Date("2027-01-10T19:30:00.000Z");
    const end = new Date("2027-01-10T21:00:00.000Z");
    const existing = new Date("2027-01-10T18:00:00.000Z");

    expect(reservationOverlaps(start, end, existing, 90)).toBe(false);
  });

  it("allows intervals on the same table at separate times", () => {
    const start = new Date("2027-01-10T21:00:00.000Z");
    const end = new Date("2027-01-10T22:30:00.000Z");
    const existing = new Date("2027-01-10T18:00:00.000Z");

    expect(reservationOverlaps(start, end, existing, 90)).toBe(false);
  });
});
