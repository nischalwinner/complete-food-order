"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import "../../guest/guest.css";
import { goToPayment, useEmbed } from "../../guest/embed";
import { bookingTime, type GuestBooking } from "../../guest/guest";
import { Btn, LoadState, NoticeProvider, useNotice } from "../../kit/kit";
import { send } from "../../lib/api";
import { money } from "../../lib/format";
import type { BookingStatus } from "../../lib/types";
import { useLoad } from "../../lib/use-load";

const HEADING: Record<BookingStatus, string> = {
  PENDING: "We have your request",
  CONFIRMED: "Your table is booked",
  SEATED: "Enjoy your meal",
  COMPLETED: "Thanks for coming",
  CANCELLED: "This booking is cancelled",
  NO_SHOW: "This booking was missed"
};

export default function BookingPage({ params }: { params: { token: string } }): JSX.Element {
  const path = `/public/bookings/${encodeURIComponent(params.token)}`;
  useEmbed();
  const loaded = useLoad<GuestBooking>(path, 8000);
  return (
    <NoticeProvider>
      <main className="g-page">
        {loaded.data ? <Details booking={loaded.data} path={path} onChange={loaded.setData} /> : <LoadState error={loaded.error} retry={() => void loaded.reload()} what="your booking" />}
      </main>
    </NoticeProvider>
  );
}

function Details({ booking, path, onChange }: { booking: GuestBooking; path: string; onChange: (booking: GuestBooking) => void }): JSX.Element {
  const notice = useNotice();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const { restaurant, status, partySize, cardStatus, feeNoticeHours, feeAppliesNow, canCancel } = booking;
  const fee = booking.feeTotal === null ? null : money(booking.feeTotal, restaurant.currency);
  const needsCard = canCancel && cardStatus === "WAITING";
  const held = needsCard && booking.holdUntil !== null;

  useEffect(() => {
    document.title = `Your booking at ${restaurant.name}`;
  }, [restaurant.name]);

  async function addCard(): Promise<void> {
    setBusy(true);
    const worked = await notice.attempt(async () => goToPayment((await send<{ cardUrl: string }>("POST", `${path}/card`)).cardUrl));
    if (!worked) setBusy(false);
  }

  async function cancel(): Promise<void> {
    setBusy(true);
    await notice.attempt(async () => onChange(await send<GuestBooking>("POST", `${path}/cancel`)), "Booking cancelled");
    setAsking(false);
    setBusy(false);
  }

  return (
    <>
      <header className="g-head"><div className="g-width"><div><h1>{restaurant.name}</h1><p>{restaurant.address ? <span>{restaurant.address}</span> : null}{restaurant.phone ? <a href={`tel:${restaurant.phone.replace(/\s/g, "")}`}>{restaurant.phone}</a> : null}</p></div></div></header>
      <div className="g-width">
        <section className="g-book">
          <div role="status">
            <h2>{held ? "Your table isn't booked yet" : HEADING[status]}</h2>
            <p><strong>{bookingTime(booking.time, restaurant.timezone)}</strong>, {partySize} {partySize === 1 ? "guest" : "guests"}, {booking.customerName}</p>
            {status === "PENDING" && !held ? <p>Your table isn&apos;t confirmed yet. We&apos;ll be in touch once we&apos;ve checked it.</p> : null}
          </div>
          {needsCard ? (
            <div className="w-callout w-callout-warn">
              <p><strong>{held ? "Add a card to finish your booking." : "Please add a card for this booking."}</strong> It isn&apos;t charged now.</p>
              <Terms fee={fee} hours={feeNoticeHours} />
              <Btn tone="main" size="large" wide disabled={busy} onClick={() => void addCard()}>Add your card</Btn>
            </div>
          ) : null}
          {canCancel && cardStatus === "SAVED" ? <div className="w-callout"><p><strong>Your card is saved.</strong> It hasn&apos;t been charged.</p><Terms fee={fee} hours={feeNoticeHours} /></div> : null}
          {!canCancel && cardStatus === "SAVED" && feeAppliesNow ? <p className="w-callout w-callout-warn">{restaurant.name} may charge {fee} to your card, as agreed when you booked.</p> : null}
          {cardStatus === "CHARGED" ? <p className="w-callout w-callout-warn">{fee} was charged to your card, as agreed when you booked.{restaurant.phone ? ` Questions? Call ${restaurant.phone}.` : ""}</p> : null}
          {asking && canCancel ? (
            <div className="w-callout w-callout-warn" role="alert">
              <p><strong>Cancel this booking?</strong> {feeAppliesNow ? `It's less than ${feeNoticeHours} hours before your booking, so ${restaurant.name} may charge ${fee} to your card.` : "There is no charge."}</p>
              <div className="w-row w-wrap"><Btn tone="danger" size="large" disabled={busy} onClick={() => void cancel()}>Yes, cancel it</Btn><Btn size="large" disabled={busy} onClick={() => setAsking(false)}>Keep booking</Btn></div>
            </div>
          ) : canCancel ? <Btn onClick={() => setAsking(true)}>Cancel booking</Btn> : <Link className="w-btn w-btn-plain" href={`/r/${restaurant.slug}/book`}>Book again</Link>}
        </section>
      </div>
    </>
  );
}

function Terms({ fee, hours }: { fee: string | null; hours: number | null }): JSX.Element {
  return <p>There is a charge of <strong>{fee}</strong> if you don&apos;t show up, or if you cancel less than {hours} hours before your booking.</p>;
}
