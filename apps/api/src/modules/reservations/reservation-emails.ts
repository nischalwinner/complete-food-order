import { Reservation, ReservationStatus, Restaurant } from "@prisma/client";
import { webUrl } from "../common/access";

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
  return {
    kind: `BOOKING_${reservation.status}`,
    subject: text.subject,
    body: `Hi ${reservation.customerName},\n\n${text.intro}\n\n${details}\n\n${contact}`
  };
}

export function bookingAlertEmail(reservation: Reservation, restaurant: Restaurant) {
  return {
    kind: "NEW_BOOKING_ALERT",
    subject: `New booking: ${guests(reservation.partySize)}, ${reservation.customerName}`,
    body: `${reservation.customerName} (${reservation.customerPhone ?? "no phone"})\n${when(reservation, restaurant)}\n${guests(reservation.partySize)}${reservation.notes ? `\nNote: ${reservation.notes}` : ""}\n\nOpen your bookings: ${webUrl()}/reservations`
  };
}
