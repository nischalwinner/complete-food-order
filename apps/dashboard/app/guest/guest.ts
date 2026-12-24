import type { Booking, BookingStatus, DayHours, OrderType } from "../lib/types";

export type GuestItem = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  allergens: string[] | null;
  /** Minor units. */
  price: number;
  modifiers: Array<{ id: string; name: string; price: number }>;
};

export type GuestRestaurant = {
  name: string;
  slug: string;
  currency: string;
  phone: string | null;
  address: string | null;
  timezone: string;
  today: string;
  openingHours: DayHours[] | null;
  isOpen: boolean;
  orderingEnabled: boolean;
  bookingEnabled: boolean;
  deliveryEnabled: boolean;
  deliveryFee: number;
  minimumOrder: number;
  surchargeRate: number;
  prepMinutes: number;
  maxPartySize: number;
  cardGuarantee: { over: number; feePerPerson: number; noticeHours: number } | null;
  onlinePaymentsAvailable: boolean;
  categories: Array<{ id: string; name: string; description: string | null; items: GuestItem[] }>;
};

export type GuestBooking = {
  status: BookingStatus;
  time: string;
  partySize: number;
  customerName: string;
  cardStatus: Booking["cardStatus"];
  feeTotal: number | null;
  feeNoticeHours: number | null;
  holdUntil: string | null;
  /** While the booking is open: whether cancelling now would cost the fee. */
  feeAppliesNow: boolean;
  canCancel: boolean;
  restaurant: { name: string; slug: string; phone: string | null; address: string | null; timezone: string; currency: string };
};

/** A booking time on the restaurant's clock. */
export function bookingTime(iso: string, timeZone: string): string {
  return new Date(iso).toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone });
}

export type TrackedOrder = {
  number: number;
  status: "PENDING_PAYMENT" | "NEW" | "PREPARING" | "READY" | "COMPLETED" | "CANCELLED";
  type: OrderType;
  currency: string;
  discount: number;
  surcharge: number;
  surchargeRate: number;
  deliveryFee: number;
  total: number;
  amountPaid: number;
  items: Array<{ name: string; quantity: number; unitPrice: number; modifiers: Array<{ name: string }> | null; notes: string | null }>;
  restaurant: { name: string; slug: string; phone: string | null; address: string | null; prepMinutes: number };
};
