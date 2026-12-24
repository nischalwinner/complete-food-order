import { Restaurant } from "@prisma/client";
import { localParts } from "./time";

/** Rate in hundredths of a percent that applies on the local day of `at`. */
export function surchargeRateAt(
  restaurant: Pick<Restaurant, "surchargeRate" | "surchargeSundays" | "surchargeDates" | "timezone">,
  at: Date
): number {
  const { date, weekday } = localParts(at, restaurant.timezone);
  const listed = Array.isArray(restaurant.surchargeDates) && restaurant.surchargeDates.includes(date);
  return listed || (restaurant.surchargeSundays && weekday === 0) ? restaurant.surchargeRate : 0;
}

export function orderTotals(order: { subtotal: number; discount: number; surchargeRate: number; deliveryFee: number }) {
  const goods = order.subtotal - order.discount;
  const surcharge = Math.round((goods * order.surchargeRate) / 10_000);
  return { surcharge, total: goods + surcharge + order.deliveryFee };
}
