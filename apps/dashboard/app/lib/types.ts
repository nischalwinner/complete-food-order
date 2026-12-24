export type DayHours = { closed: boolean; open: string; close: string };

export type Restaurant = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  currency: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  onlineOrderingEnabled: boolean;
  onlineBookingEnabled: boolean;
  autoConfirmBookings: boolean;
  deliveryEnabled: boolean;
  deliveryFee: number;
  minimumOrder: number;
  prepMinutes: number;
  maxPartySize: number;
  /** Online groups bigger than this leave a card. Null when off. */
  cardGuaranteeOver: number | null;
  /** Per guest, in minor units. */
  noShowFee: number;
  cancelNoticeHours: number;
  openingHours: DayHours[] | null;
  surchargeRate: number;
  surchargeSundays: boolean;
  surchargeDates: string[] | null;
};

export type OrderType = "DINE_IN" | "TAKEAWAY" | "DELIVERY";
export type OrderStatus = "PENDING_PAYMENT" | "NEW" | "PREPARING" | "READY" | "COMPLETED" | "CANCELLED";

export type Payment = {
  id: string;
  method: "CASH" | "CARD_TERMINAL" | "CARD_ONLINE";
  state: "PENDING" | "SUCCEEDED" | "FAILED" | "REFUNDED";
  amount: number;
  tip: number;
  createdAt: string;
};

export type OrderItem = {
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  modifiers: Array<{ name: string; price: number }> | null;
  notes: string | null;
};

export type Order = {
  id: string;
  number: number;
  type: OrderType;
  source: "STAFF" | "ONLINE";
  status: OrderStatus;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  deliveryAddress: string | null;
  notes: string | null;
  currency: string;
  subtotal: number;
  discount: number;
  discountReason: string | null;
  surcharge: number;
  surchargeRate: number;
  deliveryFee: number;
  total: number;
  amountPaid: number;
  createdAt: string;
  tableId: string | null;
  table: { id: string; tableNumber: string; name: string | null } | null;
  items: OrderItem[];
  payments: Payment[];
};

export type Summary = {
  open: { new: number; preparing: number; ready: number };
  newOnline: number;
  ordersToday: number;
  takings: { cash: number; cardTerminal: number; cardOnline: number };
  tips: number;
  bookingsToday: number;
  guestsToday: number;
  pendingBookings: number;
  onlinePaymentsAvailable: boolean;
  emailConfigured: boolean;
  surchargeRate: number;
};

export type BookingStatus = "PENDING" | "CONFIRMED" | "SEATED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

export type Booking = {
  id: string;
  tableId: string | null;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  partySize: number;
  reservationDate: string;
  durationMinutes: number;
  status: BookingStatus;
  seatedAt: string | null;
  notes: string | null;
  cancelledAt: string | null;
  /** Set while an online booking waits for the guest to add a card. */
  holdUntil: string | null;
  cardStatus: "NONE" | "WAITING" | "SAVED" | "CHARGED";
  feeTotal: number | null;
  feeNoticeHours: number | null;
};

export type TableStatus = "AVAILABLE" | "RESERVED" | "OCCUPIED" | "WAITING" | "BILL_REQUESTED" | "CLEANING" | "OUT_OF_SERVICE";

export type Table = {
  id: string;
  floorPlanId: string | null;
  tableNumber: string;
  name: string | null;
  capacity: number;
  shape: string;
  width: number;
  height: number;
  x: number;
  y: number;
  status: TableStatus;
};

export type Floor = { id: string; name: string; width: number; height: number };

export type WaitlistEntry = {
  id: string;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  partySize: number;
  quotedMinutes: number;
  notes: string | null;
  status: "WAITING" | "NOTIFIED";
  createdAt: string;
};

export type Category = { id: string; name: string; description: string | null; isActive: boolean; sortOrder: number };
export type Modifier = { id: string; name: string; price: number; isActive: boolean; deletedAt?: string | null };
export type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  categoryId: string;
  /** Decimal amount in the restaurant's currency. */
  price: number;
  imageUrl: string | null;
  isActive: boolean;
  availableOnline: boolean;
  modifiers: Array<{ modifier: Modifier }>;
};

export function tableLabel(table: { tableNumber: string }): string {
  return `Table ${table.tableNumber}`;
}

export const ORDER_TYPE_LABEL: Record<OrderType, string> = { DINE_IN: "Eat in", TAKEAWAY: "Collection", DELIVERY: "Delivery" };
export const METHOD_LABEL: Record<Payment["method"], string> = { CASH: "Cash", CARD_TERMINAL: "Card machine", CARD_ONLINE: "Card online" };
