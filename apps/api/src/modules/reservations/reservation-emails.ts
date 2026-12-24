import { BookingCardStatus, Reservation, ReservationStatus, Restaurant } from "@prisma/client";
import { webUrl } from "../common/access";
import { formatMinor } from "../common/money";

export function bookingUrl(manageToken: string): string {
  return `${webUrl()}/booking/${manageToken}`;
}

/** The one wording of the fee terms, used in emails and on Stripe's card page. */
export function feeTerms(feeTotal: number, noticeHours: number, partySize: number, restaurant: Pick<Restaurant, "name" | "currency">): string {
  const total = formatMinor(feeTotal, restaurant.currency);
  const each = formatMinor(Math.round(feeTotal / partySize), restaurant.currency);
  return `Your card isn't charged now. ${restaurant.name} may charge ${each} per person (${total} in total) if you don't show up, or if you cancel less than ${noticeHours} hours before your booking.`;
}

function when(reservation: Reservation, restaurant: Restaurant): string {
  const options: Intl.DateTimeFormatOptions = { dateStyle: "full", timeStyle: "short" };
  try {
    return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: restaurant.timezone }).format(reservation.reservationDate);
  } catch {
    return `${new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(reservation.reservationDate)} (UTC)`;
  }
}

function guests(count: number): string {
  return `${count} ${count === 1 ? "guest" : "guests"}`;
}

export function guestBookingEmail(reservation: Reservation, restaurant: Restaurant) {
  const details = `${when(reservation, restaurant)}\n${guests(reservation.partySize)}`;
  const contact = [restaurant.name, restaurant.address, restaurant.phone].filter(Boolean).join("\n");
  const wording: Partial<Record<ReservationStatus, { subject: string; intro: string }>> = {
    PENDING: {
      subject: `We've got your booking request for ${restaurant.name}`,
      intro: "Thanks for your booking request. We'll email you as soon as it's confirmed."
    },
    CONFIRMED: { subject: `Your table at ${restaurant.name} is confirmed`, intro: "Your table is booked. We look forward to seeing you." },
    CANCELLED: { subject: `Your booking at ${restaurant.name} was cancelled`, intro: "Your booking has been cancelled." }
  };
  const text = wording[reservation.status];
  if (!text) return null;
  const { feeTotal, feeNoticeHours, manageToken } = reservation;
  const active = reservation.status !== ReservationStatus.CANCELLED;
  const terms = active && reservation.cardStatus === BookingCardStatus.SAVED && feeTotal !== null && feeNoticeHours !== null
    ? `\n\n${feeTerms(feeTotal, feeNoticeHours, reservation.partySize, restaurant)}`
    : "";
  const link = active && manageToken ? `\n\nView or cancel your booking: ${bookingUrl(manageToken)}` : "";
  return {
    kind: `BOOKING_${reservation.status}`,
    subject: text.subject,
    body: `Hi ${reservation.customerName},\n\n${text.intro}\n\n${details}${terms}${link}\n\n${contact}`
  };
}

export function cardRequestEmail(reservation: Reservation, restaurant: Restaurant, terms: string, link: string) {
  return {
    kind: "BOOKING_CARD_REQUEST",
    subject: `Please add a card for your booking at ${restaurant.name}`,
    body: `Hi ${reservation.customerName},\n\nTo hold your table for ${guests(reservation.partySize)} on ${when(reservation, restaurant)}, please add a card.\n\n${terms}\n\nAdd your card: ${link}`
  };
}

export function feeChargedEmail(reservation: Reservation, restaurant: Restaurant, amount: number) {
  const reason = reservation.status === ReservationStatus.NO_SHOW ? "because the booking was missed" : "because the booking was cancelled late";
  return {
    kind: "BOOKING_FEE_CHARGED",
    subject: `${restaurant.name} charged a booking fee`,
    body: `Hi ${reservation.customerName},\n\nWe charged ${formatMinor(amount, restaurant.currency)} to your card ${reason}, as agreed when you booked.\n\n${when(reservation, restaurant)}\n${guests(reservation.partySize)}${restaurant.phone ? `\n\nQuestions? Call us on ${restaurant.phone}.` : ""}`
  };
}

export function guestCancelledAlertEmail(reservation: Reservation, restaurant: Restaurant, late: boolean) {
  return {
    kind: "BOOKING_CANCELLED_ALERT",
    subject: `Cancelled: ${reservation.customerName}, ${guests(reservation.partySize)}`,
    body: `${reservation.customerName} cancelled their booking.\n${when(reservation, restaurant)}${late ? "\n\nThis was a late cancellation, so you can charge the fee from the booking." : ""}\n\nOpen your bookings: ${webUrl()}/reservations`
  };
}

export function bookingAlertEmail(reservation: Reservation, restaurant: Restaurant) {
  return {
    kind: "NEW_BOOKING_ALERT",
    subject: `New booking: ${guests(reservation.partySize)}, ${reservation.customerName}`,
    body: `${reservation.customerName} (${reservation.customerPhone ?? "no phone"})\n${when(reservation, restaurant)}\n${guests(reservation.partySize)}${reservation.notes ? `\nNote: ${reservation.notes}` : ""}\n\nOpen your bookings: ${webUrl()}/reservations`
  };
}
