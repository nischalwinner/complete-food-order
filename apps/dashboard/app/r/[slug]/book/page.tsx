"use client";

import { type FormEvent, useEffect, useState } from "react";
import "../../../guest/guest.css";
import type { GuestRestaurant } from "../../../guest/guest";
import { GuestHead } from "../../../guest/guest-head";
import { Btn, Empty, Field, Input, LoadState, NoticeProvider, Stepper, useNotice } from "../../../kit/kit";
import { send } from "../../../lib/api";
import { addDays } from "../../../lib/format";
import { useLoad } from "../../../lib/use-load";

type Slot = { time: string; label: string; available: boolean };
type Booked = { status: "PENDING" | "CONFIRMED"; time: string; partySize: number };
const DAYS_AHEAD = 90;

export default function BookPage({ params }: { params: { slug: string } }): JSX.Element {
  const loaded = useLoad<GuestRestaurant>(`/public/restaurants/${encodeURIComponent(params.slug)}`);
  return (
    <NoticeProvider>
      <main className="g-page">
        {loaded.data ? <Booking restaurant={loaded.data} /> : <LoadState error={loaded.error} retry={() => void loaded.reload()} what="the booking page" />}
      </main>
    </NoticeProvider>
  );
}

function Booking({ restaurant }: { restaurant: GuestRestaurant }): JSX.Element {
  const notice = useNotice();
  const [partySize, setPartySize] = useState(Math.min(2, restaurant.maxPartySize));
  const [date, setDate] = useState(restaurant.today);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [booked, setBooked] = useState<Booked | null>(null);
  const slots = useLoad<Slot[]>(restaurant.bookingEnabled ? `/public/restaurants/${restaurant.slug}/availability?date=${date}&partySize=${partySize}` : null, 60_000);
  const slot = slots.data?.find((entry) => entry.time === time && entry.available);
  const when = (iso: string): string => new Date(iso).toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: restaurant.timezone });

  useEffect(() => {
    document.title = `Book a table at ${restaurant.name}`;
  }, [restaurant.name]);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!slot) return;
    setBusy(true);
    const worked = await notice.attempt(async () => {
      setBooked(await send<Booked>("POST", `/public/restaurants/${restaurant.slug}/bookings`, {
        time: slot.time, partySize, customerName: name, customerEmail: email, customerPhone: phone, ...(notes.trim() ? { notes: notes.trim() } : {})
      }));
      window.scrollTo(0, 0);
    });
    if (!worked) void slots.reload();
    setBusy(false);
  }

  return (
    <>
      <GuestHead restaurant={restaurant} page="book" />
      <div className="g-width">
        {booked ? (
          <section className="g-book" role="status">
            <h2>{booked.status === "CONFIRMED" ? "Your table is booked" : "We have your request"}</h2>
            <p><strong>{when(booked.time)}</strong>, {booked.partySize} {booked.partySize === 1 ? "guest" : "guests"}</p>
            <p>{booked.status === "CONFIRMED" ? `See you soon, ${name}.` : "Your table isn't confirmed yet. We'll be in touch once we've checked it."}{restaurant.phone ? ` To change it, call ${restaurant.phone}.` : ""}</p>
            <Btn onClick={() => { setBooked(null); setTime(null); void slots.reload(); }}>Book another table</Btn>
          </section>
        ) : !restaurant.bookingEnabled ? (
          <section className="g-book"><Empty title="Online booking is off right now">{restaurant.phone ? `Call ${restaurant.phone} to book.` : "Please call us to book."}</Empty></section>
        ) : (
          <form className="g-book" onSubmit={(event) => void submit(event)}>
            <h2>Book a table</h2>
            <div className="w-cols">
              <div className="w-field"><span className="w-label">Guests</span><Stepper label="Guests" value={partySize} max={restaurant.maxPartySize} onChange={(value) => { setPartySize(value); setTime(null); }} /></div>
              <Field label="Date"><Input required type="date" min={restaurant.today} max={addDays(restaurant.today, DAYS_AHEAD)} value={date} onChange={(event) => { if (event.target.value) { setDate(event.target.value); setTime(null); } }} /></Field>
            </div>
            {partySize === restaurant.maxPartySize ? <p className="w-hint">For more than {restaurant.maxPartySize} guests, please call{restaurant.phone ? ` ${restaurant.phone}` : " us"}.</p> : null}
            <div>
              <h3 className="w-label">Time</h3>
              {!slots.data ? <LoadState error={slots.error} retry={() => void slots.reload()} what="times" /> : null}
              {slots.data?.length === 0 ? <Empty title="No tables on this day">Please try another date.</Empty> : null}
              <div className="g-slots" role="group" aria-label="Time">
                {slots.data?.map((entry) => <button key={entry.time} type="button" disabled={!entry.available} aria-pressed={entry.time === time} onClick={() => setTime(entry.time)}>{entry.label}</button>)}
              </div>
            </div>
            {slot ? (
              <div>
                <Field label="Name"><Input required maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></Field>
                <div className="w-cols">
                  <Field label="Phone"><Input required type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
                  <Field label="Email"><Input required type="email" inputMode="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
                </div>
                <Field label="Anything we should know? (optional)"><Input maxLength={180} placeholder="Birthday, high chair, allergies" value={notes} onChange={(event) => setNotes(event.target.value)} /></Field>
                <Btn tone="main" size="large" wide type="submit" disabled={busy}>{busy ? "Booking…" : `Book ${slot.label} for ${partySize}`}</Btn>
              </div>
            ) : null}
          </form>
        )}
      </div>
    </>
  );
}
