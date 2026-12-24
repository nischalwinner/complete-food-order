import { orderTotals, surchargeRateAt } from "./surcharge";

const restaurant = { surchargeRate: 1000, surchargeSundays: true, surchargeDates: ["2026-12-25"], timezone: "Australia/Sydney" };

describe("surcharge", () => {
  it("follows the restaurant's local day", () => {
    // Saturday 13:30 UTC is already Sunday in Sydney; Sunday 13:30 UTC is Monday there.
    expect(surchargeRateAt(restaurant, new Date("2026-12-19T13:30:00Z"))).toBe(1000);
    expect(surchargeRateAt(restaurant, new Date("2026-12-20T13:30:00Z"))).toBe(0);
  });

  it("applies on listed dates", () => {
    expect(surchargeRateAt(restaurant, new Date("2026-12-25T02:00:00Z"))).toBe(1000);
    expect(surchargeRateAt(restaurant, new Date("2026-12-23T02:00:00Z"))).toBe(0);
  });

  it("is charged after discounts and not on delivery", () => {
    expect(orderTotals({ subtotal: 5000, discount: 1000, surchargeRate: 1000, deliveryFee: 500 })).toEqual({ surcharge: 400, total: 4900 });
  });
});
