"use client";

import { type FormEvent, useState } from "react";
import { Btn, Choice, Field, Input, Pill, Sheet, Stepper, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { localParts, zonedToUtc } from "../lib/format";
import type { Booking, BookingStatus, Table } from "../lib/types";
import { BookingCard, canAskForCard, feeDue } from "./booking-card";
import { useWorkspace } from "./context";

export type BookingDraft = { booking?: Booking; date: string; time?: string; tableId?: string };

export const BOOKING_LABEL: Record<BookingStatus, string> = {
  PENDING: "To confirm", CONFIRMED: "Confirmed", SEATED: "Seated", COMPLETED: "Finished", CANCELLED: "Cancelled", NO_SHOW: "No-show"
};
export const BOOKING_TONE: Record<BookingStatus, "amber" | "blue" | "green" | "grey" | "red"> = {
  PENDING: "amber", CONFIRMED: "blue", SEATED: "green", COMPLETED: "grey", CANCELLED: "grey", NO_SHOW: "red"
};

/** Online bookings waiting for the guest's card aren't staff's to confirm yet. */
export function bookingState(booking: Booking): { label: string; tone: (typeof BOOKING_TONE)[BookingStatus] } {
  return booking.holdUntil ? { label: "Adding card", tone: "grey" } : { label: BOOKING_LABEL[booking.status], tone: BOOKING_TONE[booking.status] };
}

const LENGTHS = [60, 90, 120, 150, 180];

export function byNumber(a: Table, b: Table): number {
  return a.tableNumber.localeCompare(b.tableNumber, undefined, { numeric: true });
}

function TableSelect({ tables, value, partySize, emptyLabel, onChange }: {
  tables: Table[]; value: string; partySize: number; emptyLabel: string; onChange: (id: string) => void;
}): JSX.Element {
  return (
    <select className="w-input" value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{emptyLabel}</option>
      {[...tables].sort(byNumber).map((table) => (
        <option key={table.id} value={table.id}>
          {table.tableNumber}{table.name ? `, ${table.name}` : ""} ({table.capacity} seats{table.capacity < partySize ? ", too small" : ""})
        </option>
      ))}
    </select>
  );
}

export function BookingSheet({ draft, tables, onSaved, onClose }: { draft: BookingDraft; tables: Table[]; onSaved: () => void; onClose: () => void }): JSX.Element {
  const { restaurant, reloadSummary, sell, summary } = useWorkspace();
  const notice = useNotice();
  const [booking, setBooking] = useState(draft.booking);
  const start = booking ? localParts(new Date(booking.reservationDate), restaurant.timezone) : null;
  const [name, setName] = useState(booking?.customerName ?? "");
  const [phone, setPhone] = useState(booking?.customerPhone ?? "");
  const [email, setEmail] = useState(booking?.customerEmail ?? "");
  const [partySize, setPartySize] = useState(booking?.partySize ?? 2);
  const [date, setDate] = useState(start?.date ?? draft.date);
  const [time, setTime] = useState(start?.time ?? draft.time ?? "18:00");
  const [length, setLength] = useState(booking?.durationMinutes ?? 90);
  const [tableId, setTableId] = useState(booking?.tableId ?? draft.tableId ?? "");
  const [notes, setNotes] = useState(booking?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const active = !booking || ["PENDING", "CONFIRMED", "SEATED"].includes(booking.status);

  async function save(status?: BookingStatus): Promise<void> {
    if (status === "SEATED" && !tableId) {
      notice.warn(new Error("Choose a table first."));
      return;
    }
    const details = {
      customerName: name.trim(),
      ...(phone.trim() ? { customerPhone: phone.trim() } : {}),
      ...(email.trim() ? { customerEmail: email.trim() } : {}),
      partySize,
      reservationTime: zonedToUtc(date, time, restaurant.timezone).toISOString(),
      durationMinutes: length,
      ...(tableId ? { tableId } : booking ? { tableId: null } : {}),
      notes: notes.trim()
    };
    setBusy(true);
    let saved: Booking | null = null;
    const worked = await notice.attempt(
      async () => { saved = await (booking
        ? send<Booking>("PATCH", `/reservations/${booking.id}`, active ? { ...details, ...(status ? { status } : {}) } : { status })
        : send<Booking>("POST", "/reservations", { ...details, restaurantId: restaurant.id, status: status ?? "CONFIRMED" })); },
      booking ? (status ? BOOKING_LABEL[status] : "Booking saved") : "Booking added"
    );
    setBusy(false);
    if (!worked) return;
    onSaved();
    void reloadSummary();
    if (saved && cardNeedsAttention(saved, !booking)) setBooking(saved);
    else onClose();
  }

  /** Keeps the booking open when there is a fee to decide on, or a big new group to ask for a card. */
  function cardNeedsAttention(saved: Booking, isNew: boolean): boolean {
    const over = restaurant.cardGuaranteeOver;
    return feeDue(saved) || (isNew && over !== null && saved.partySize > over && canAskForCard(saved) && summary?.onlinePaymentsAvailable === true);
  }

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    void save();
  };

  return (
    <Sheet
      wide
      title={booking ? <>{booking.customerName} <Pill tone={bookingState(booking).tone}>{bookingState(booking).label}</Pill></> : "New booking"}
      onClose={onClose}
      footer={
        <>
          {booking?.status === "PENDING" ? <Btn tone="main" size="large" disabled={busy} onClick={() => void save("CONFIRMED")}>Confirm</Btn> : null}
          {booking && ["PENDING", "CONFIRMED"].includes(booking.status) ? <Btn size="large" disabled={busy} onClick={() => void save("SEATED")}>Seat now</Btn> : null}
          {booking?.status === "SEATED" ? <Btn size="large" disabled={busy} onClick={() => void save("COMPLETED")}>Guests left</Btn> : null}
          {booking?.status === "SEATED" && booking.tableId ? <Btn size="large" onClick={() => { onClose(); sell({ tableId: booking.tableId as string }); }}>Take order</Btn> : null}
          {active ? <Btn tone={booking?.status === "PENDING" ? "plain" : "main"} size="large" type="submit" form="booking-form" disabled={busy}>{booking ? "Save" : "Add booking"}</Btn> : null}
          {booking && !active ? <Btn size="large" disabled={busy} onClick={() => void save("CONFIRMED")}>Bring back</Btn> : null}
        </>
      }
    >
      {booking ? <BookingCard booking={booking} onChange={(changed) => { setBooking(changed); onSaved(); }} /> : null}
      <form id="booking-form" onSubmit={submit}>
        <fieldset disabled={!active} className="w-plainset">
          <div className="w-cols">
            <Field label="Name"><Input required value={name} maxLength={100} autoComplete="off" onChange={(event) => setName(event.target.value)} /></Field>
            <Field label="Phone"><Input type="tel" inputMode="tel" autoComplete="off" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
          </div>
          <div className="w-cols">
            <div className="w-field"><span className="w-label">Guests</span><Stepper label="Guests" value={partySize} onChange={setPartySize} /></div>
            <Field label="Date"><Input required type="date" value={date} onChange={(event) => setDate(event.target.value)} /></Field>
            <Field label="Time"><Input required type="time" step={900} value={time} onChange={(event) => setTime(event.target.value)} /></Field>
          </div>
          <div className="w-field">
            <span className="w-label">How long</span>
            <Choice label="How long" value={length} options={Array.from(new Set([...LENGTHS, length])).sort((a, b) => a - b).map((value) => ({ value, label: value % 60 ? `${Math.floor(value / 60)}½ h`.replace("0½ h", `${value} min`) : `${value / 60} h` }))} onChange={setLength} />
          </div>
          <Field label="Table"><TableSelect tables={tables} value={tableId} partySize={partySize} emptyLabel="Choose later" onChange={setTableId} /></Field>
          <Field label="Email" hint="We'll email them when the booking is confirmed, moved or cancelled."><Input type="email" inputMode="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
          <Field label="Notes"><Input value={notes} maxLength={180} placeholder="Birthday, high chair, allergies" onChange={(event) => setNotes(event.target.value)} /></Field>
        </fieldset>
      </form>
      {booking && ["PENDING", "CONFIRMED"].includes(booking.status) ? (
        <div className="w-row w-wrap">
          <Btn disabled={busy} onClick={() => void save("NO_SHOW")}>Didn&apos;t show up</Btn>
          <Btn tone="danger" disabled={busy} onClick={() => void save("CANCELLED")}>Cancel booking</Btn>
        </div>
      ) : null}
    </Sheet>
  );
}

/** Seats guests who arrive without a booking, or a party from the waitlist. */
export function SeatSheet({ tables, tableId: initialTable = "", entry, onSeated, onClose }: {
  tables: Table[];
  tableId?: string;
  entry?: { id: string; customerName: string; partySize: number };
  onSeated: () => void;
  onClose: () => void;
}): JSX.Element {
  const { restaurant, reloadSummary } = useWorkspace();
  const notice = useNotice();
  const [name, setName] = useState("");
  const [partySize, setPartySize] = useState(entry?.partySize ?? 2);
  const [tableId, setTableId] = useState(initialTable);
  const [length, setLength] = useState(90);
  const [busy, setBusy] = useState(false);
  const free = tables.filter((table) => table.status === "AVAILABLE" || table.id === initialTable);

  async function seat(): Promise<void> {
    setBusy(true);
    const worked = await notice.attempt(() => entry
      ? send("POST", `/waitlist/${entry.id}/seat`, { tableId, durationMinutes: length })
      : send("POST", "/reservations", {
          restaurantId: restaurant.id, customerName: name.trim() || "Walk-in", partySize, tableId, status: "SEATED",
          reservationTime: new Date().toISOString(), durationMinutes: length
        }), "Guests seated");
    setBusy(false);
    if (!worked) return;
    onSeated();
    void reloadSummary();
    onClose();
  }

  return (
    <Sheet title={entry ? `Seat ${entry.customerName}` : "Seat walk-in"} onClose={onClose} footer={<Btn tone="main" size="large" wide disabled={busy || !tableId} onClick={() => void seat()}>Seat guests</Btn>}>
      {entry ? null : (
        <>
          <div className="w-field"><span className="w-label">Guests</span><Stepper label="Guests" value={partySize} onChange={setPartySize} /></div>
          <Field label="Name (optional)"><Input value={name} maxLength={100} autoComplete="off" onChange={(event) => setName(event.target.value)} /></Field>
        </>
      )}
      <Field label="Table"><TableSelect tables={free} value={tableId} partySize={partySize} emptyLabel="Choose a table" onChange={setTableId} /></Field>
      <div className="w-field">
        <span className="w-label">How long</span>
        <Choice label="How long" value={length} options={[45, 60, 90, 120].map((value) => ({ value, label: `${value} min` }))} onChange={setLength} />
      </div>
    </Sheet>
  );
}

export function WaitlistAdd({ onAdded, onClose }: { onAdded: () => void; onClose: () => void }): JSX.Element {
  const { restaurant } = useWorkspace();
  const notice = useNotice();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [quoted, setQuoted] = useState(15);
  const [busy, setBusy] = useState(false);

  async function add(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    const worked = await notice.attempt(() => send("POST", "/waitlist", {
      restaurantId: restaurant.id, customerName: name.trim(), partySize, quotedMinutes: quoted,
      ...(phone.trim() ? { customerPhone: phone.trim() } : {}),
      ...(email.trim() ? { customerEmail: email.trim() } : {})
    }), `${name.trim()} is on the waitlist`);
    setBusy(false);
    if (!worked) return;
    onClose();
    onAdded();
  }

  return (
    <Sheet title="Add to waitlist" onClose={onClose} footer={<Btn tone="main" size="large" wide type="submit" form="waitlist-form" disabled={busy}>Add to waitlist</Btn>}>
      <form id="waitlist-form" onSubmit={(event) => void add(event)}>
        <Field label="Name"><Input required value={name} maxLength={100} autoComplete="off" onChange={(event) => setName(event.target.value)} /></Field>
        <div className="w-field"><span className="w-label">Guests</span><Stepper label="Guests" value={partySize} onChange={setPartySize} /></div>
        <div className="w-field">
          <span className="w-label">Wait you told them</span>
          <Choice label="Wait you told them" value={quoted} options={[10, 15, 30, 45, 60].map((value) => ({ value, label: `${value} min` }))} onChange={setQuoted} />
        </div>
        <Field label="Phone (optional)"><Input type="tel" inputMode="tel" autoComplete="off" value={phone} maxLength={40} onChange={(event) => setPhone(event.target.value)} /></Field>
        <Field label="Email (optional)" hint="So we can email them when the table is ready."><Input type="email" inputMode="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
      </form>
    </Sheet>
  );
}
