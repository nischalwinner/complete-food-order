"use client";

import { useState } from "react";
import { Btn, Input, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { money } from "../lib/format";
import type { Booking } from "../lib/types";
import { useWorkspace } from "./context";

const HOUR = 3_600_000;

/** A missed or late-cancelled booking whose saved card can still be charged. */
export function feeDue(booking: Booking): boolean {
  if (booking.cardStatus !== "SAVED") return false;
  const start = Date.parse(booking.reservationDate);
  if (booking.status === "NO_SHOW") return start <= Date.now();
  return booking.status === "CANCELLED" && booking.cancelledAt !== null && booking.feeNoticeHours !== null
    && Date.parse(booking.cancelledAt) > start - booking.feeNoticeHours * HOUR;
}

export function canAskForCard(booking: Booking): boolean {
  return ["PENDING", "CONFIRMED"].includes(booking.status) && Date.parse(booking.reservationDate) > Date.now()
    && ["NONE", "WAITING"].includes(booking.cardStatus) && !booking.holdUntil;
}

export function cardNote(booking: Booking): string | null {
  if (feeDue(booking)) return "fee can be charged";
  if (booking.cardStatus === "CHARGED") return "fee charged";
  if (booking.cardStatus === "SAVED") return "card saved";
  return booking.cardStatus === "WAITING" && ["PENDING", "CONFIRMED"].includes(booking.status) ? "no card yet" : null;
}

/** The card part of a booking: ask for one, see it, or charge the fee. */
export function BookingCard({ booking, onChange }: { booking: Booking; onChange: (booking: Booking) => void }): JSX.Element | null {
  const { restaurant, summary, isManager } = useWorkspace();
  const notice = useNotice();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const { partySize, cardStatus, feeNoticeHours } = booking;
  const fee = booking.feeTotal === null ? "" : money(booking.feeTotal, restaurant.currency);
  const askable = canAskForCard(booking) && summary?.onlinePaymentsAvailable === true;
  if (cardStatus === "NONE" && !askable) return null;

  async function ask(): Promise<void> {
    setBusy(true);
    await notice.attempt(async () => {
      const { url, email } = await send<{ url: string; email: { status: string } | null }>("POST", `/reservations/${booking.id}/request-card`);
      setLink(url);
      const feeTotal = restaurant.noShowFee * partySize;
      onChange({ ...booking, cardStatus: "WAITING", feeTotal, feeNoticeHours: restaurant.cancelNoticeHours });
      if (email?.status === "SENT") notice.say("Card link emailed to the guest");
      else notice.warn(new Error(email ? "The email didn't go out. Copy the link and send it yourself." : "This booking has no email. Copy the link and send it yourself."));
    });
    setBusy(false);
  }

  async function charge(): Promise<void> {
    setBusy(true);
    await notice.attempt(async () => onChange(await send<Booking>("POST", `/reservations/${booking.id}/charge-fee`)), `${fee} charged`);
    setConfirming(false);
    setBusy(false);
  }

  const terms = `${fee} for a no-show or cancelling less than ${feeNoticeHours} hours before`;
  return (
    <section className={`w-callout ${feeDue(booking) || cardStatus === "WAITING" ? "w-callout-warn" : ""}`} aria-label="Card">
      {cardStatus === "NONE" ? <p><strong>No card for this booking.</strong> You can ask for one: {money(restaurant.noShowFee * partySize, restaurant.currency)} for a no-show or cancelling less than {restaurant.cancelNoticeHours} hours before.</p> : null}
      {cardStatus === "WAITING" ? <p><strong>{booking.holdUntil ? "The guest is adding a card now." : "Waiting for the guest's card."}</strong> {booking.holdUntil ? "The table is released if they don't finish. " : ""}Fee: {terms}.</p> : null}
      {cardStatus === "SAVED" && !feeDue(booking) ? <p><strong>Card saved.</strong> Fee: {terms}.</p> : null}
      {cardStatus === "CHARGED" ? <p><strong>{fee} was charged</strong> to the guest&apos;s card. To refund it, use your Stripe Dashboard.</p> : null}
      {feeDue(booking) ? (
        <>
          <p><strong>You can charge {fee}</strong> because {booking.status === "NO_SHOW" ? "the guest didn't show up" : "the booking was cancelled late"}. {isManager ? "Don't charge it if the restaurant cancelled." : "Ask a manager to charge it."}</p>
          {!isManager ? null : confirming ? (
            <div className="w-row w-wrap"><Btn tone="danger" disabled={busy} onClick={() => void charge()}>{busy ? "Charging…" : `Yes, charge ${fee}`}</Btn><Btn disabled={busy} onClick={() => setConfirming(false)}>Don&apos;t charge</Btn></div>
          ) : <Btn tone="main" onClick={() => setConfirming(true)}>Charge {fee}</Btn>}
        </>
      ) : null}
      {askable ? <Btn disabled={busy} onClick={() => void ask()}>{cardStatus === "NONE" ? "Ask for a card" : "Send the card link again"}</Btn> : null}
      {link ? (
        <div className="w-row">
          <Input readOnly aria-label="Card link" value={link} onFocus={(event) => event.currentTarget.select()} />
          <Btn onClick={() => void notice.attempt(() => navigator.clipboard.writeText(link), "Link copied")}>Copy link</Btn>
        </div>
      ) : null}
    </section>
  );
}
