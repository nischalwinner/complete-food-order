import { ReservationStatus } from "@prisma/client";
import { feeApplies, isLate } from "./guarantees.service";

const sevenPm = new Date("2027-01-10T19:00:00Z");
const elevenAm = new Date("2027-01-10T11:00:00Z");
const booking = { reservationDate: sevenPm, feeNoticeHours: 8, cancelledAt: null };

describe("booking fee rules", () => {
  it("is free to cancel up to exactly 8 hours before", () => {
    expect(isLate(sevenPm, 8, elevenAm)).toBe(false);
    expect(isLate(sevenPm, 8, new Date(elevenAm.getTime() + 1))).toBe(true);
  });

  it("applies to no-shows and late cancellations only", () => {
    const late = new Date("2027-01-10T15:00:00Z");
    expect(feeApplies({ ...booking, status: ReservationStatus.NO_SHOW }, sevenPm)).toBe(true);
    expect(feeApplies({ ...booking, status: ReservationStatus.NO_SHOW }, late)).toBe(false);
    expect(feeApplies({ ...booking, status: ReservationStatus.CANCELLED, cancelledAt: late })).toBe(true);
    expect(feeApplies({ ...booking, status: ReservationStatus.CANCELLED, cancelledAt: elevenAm })).toBe(false);
    expect(feeApplies({ ...booking, status: ReservationStatus.COMPLETED })).toBe(false);
    expect(feeApplies({ ...booking, status: ReservationStatus.CONFIRMED })).toBe(false);
  });
});
