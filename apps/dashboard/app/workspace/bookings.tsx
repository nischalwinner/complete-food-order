"use client";

import { ChevronLeft, ChevronRight, Phone } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from "react";
import { Btn, Choice, Empty, LoadState, Pill, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { addDays, dayLabel, localParts, minutesSince, zonedToUtc } from "../lib/format";
import type { Booking, Table, WaitlistEntry } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { cardNote } from "./booking-card";
import { bookingState, type BookingDraft, BookingSheet, byNumber, SeatSheet, WaitlistAdd } from "./booking-sheets";
import { useWorkspace } from "./context";
import { useNow } from "./home";
import { ViewHead } from "./view-head";

const MINUTE = 60_000;
const SNAP = 15;
const PX_PER_MINUTE = 2;
const ROW_HEIGHT = 64;
const LABEL_WIDTH = 104;
const DRAG_THRESHOLD = 8;

export function BookingsView(): JSX.Element {
  const { restaurant, reloadSummary } = useWorkspace();
  const { id, timezone } = restaurant;
  const now = useNow();
  const today = localParts(new Date(now), timezone).date;
  const [date, setDate] = useState(today);
  const [mode, setMode] = useState<"timeline" | "list">("timeline");
  const [draft, setDraft] = useState<BookingDraft | null>(null);
  const [seating, setSeating] = useState<WaitlistEntry | "walk-in" | null>(null);
  const [adding, setAdding] = useState(false);
  const from = zonedToUtc(date, "00:00", timezone);
  // Late sittings run past midnight, so load into the early hours of the next day.
  const to = zonedToUtc(addDays(date, 1), "04:00", timezone);
  const bookings = useLoad<Booking[]>(`/reservations?restaurantId=${id}&from=${from.toISOString()}&to=${to.toISOString()}`, 15_000);
  const tables = useLoad<Table[]>(`/tables?restaurantId=${id}`, 15_000);
  const waitlist = useLoad<WaitlistEntry[]>(`/waitlist?restaurantId=${id}`, 15_000);
  const refresh = (): void => {
    void bookings.reload();
    void tables.reload();
    void waitlist.reload();
    void reloadSummary();
  };
  const live = (bookings.data ?? []).filter((booking) => ["PENDING", "CONFIRMED", "SEATED", "COMPLETED"].includes(booking.status));
  const unassigned = live.filter((booking) => !booking.tableId && booking.status !== "COMPLETED");
  const guests = live.reduce((sum, booking) => sum + booking.partySize, 0);

  return (
    <>
      <ViewHead title="Bookings" note={bookings.data ? `${live.length} bookings, ${guests} guests` : undefined}>
        <Btn onClick={() => setSeating("walk-in")}>Seat walk-in</Btn>
        <Btn tone="main" onClick={() => setDraft({ date })}>New booking</Btn>
      </ViewHead>
      <div className="w-row w-wrap w-daybar">
        <Btn aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}><ChevronLeft size={24} /></Btn>
        <label className="w-day">
          <strong>{dayLabel(date, today)}</strong>
          <input type="date" aria-label="Choose a day" value={date} onChange={(event) => event.target.value && setDate(event.target.value)} />
        </label>
        <Btn aria-label="Next day" onClick={() => setDate(addDays(date, 1))}><ChevronRight size={24} /></Btn>
        {date === today ? null : <Btn onClick={() => setDate(today)}>Today</Btn>}
        <span className="w-spacer" />
        <Choice label="View" value={mode} options={[{ value: "timeline", label: "Timeline" }, { value: "list", label: "List" }]} onChange={setMode} />
      </div>

      <div className="w-bookings">
        <div className="w-bookings-main">
          {!bookings.data || !tables.data ? <LoadState error={bookings.error ?? tables.error} retry={refresh} what="bookings" /> : null}
          {unassigned.length ? (
            <div className="w-unassigned">
              <strong>Needs a table</strong>
              {unassigned.map((booking) => (
                <Btn key={booking.id} onClick={() => setDraft({ booking, date })}>
                  {localParts(new Date(booking.reservationDate), timezone).time} {booking.customerName} ({booking.partySize})
                </Btn>
              ))}
            </div>
          ) : null}
          {bookings.data && tables.data && mode === "timeline" ? (
            tables.data.length ? (
              <Timeline date={date} now={now} bookings={live} tables={[...tables.data].sort(byNumber)} onOpen={(booking) => setDraft({ booking, date })} onNew={(tableId, time) => setDraft({ date, tableId, time })} onMoved={refresh} />
            ) : <Empty title="Add your tables first">Go to Tables and choose Edit layout.</Empty>
          ) : null}
          {bookings.data && mode === "list" ? <BookingList bookings={bookings.data} tables={tables.data ?? []} timezone={timezone} onOpen={(booking) => setDraft({ booking, date })} /> : null}
        </div>
        <aside className="w-waitlist" aria-label="Waitlist">
          <div className="w-section-head"><h2>Waitlist</h2><Btn onClick={() => setAdding(true)}>Add</Btn></div>
          {!waitlist.data ? <LoadState error={waitlist.error} retry={() => void waitlist.reload()} what="the waitlist" /> : null}
          {waitlist.data?.length === 0 ? <Empty title="Nobody waiting" /> : null}
          {waitlist.data?.map((entry) => <WaitCard key={entry.id} entry={entry} now={now} onSeat={() => setSeating(entry)} onChange={() => void waitlist.reload()} />)}
        </aside>
      </div>
      {draft ? <BookingSheet draft={draft} tables={tables.data ?? []} onSaved={refresh} onClose={() => setDraft(null)} /> : null}
      {seating ? <SeatSheet tables={tables.data ?? []} {...(seating === "walk-in" ? {} : { entry: seating })} onSeated={refresh} onClose={() => setSeating(null)} /> : null}
      {adding ? <WaitlistAdd onAdded={() => void waitlist.reload()} onClose={() => setAdding(false)} /> : null}
    </>
  );
}

function WaitCard({ entry, now, onSeat, onChange }: { entry: WaitlistEntry; now: number; onSeat: () => void; onChange: () => void }): JSX.Element {
  const notice = useNotice();
  const waited = minutesSince(entry.createdAt, now);
  const act = (action: "notify" | "leave", done: string): void => void notice.attempt(() => send("POST", `/waitlist/${entry.id}/${action}`), done).then(onChange);
  return (
    <article className="w-card w-wait">
      <div className="w-card-top"><strong>{entry.customerName}</strong><span>{entry.partySize} guests</span></div>
      <span className={waited > entry.quotedMinutes ? "w-late" : ""}>Waited {waited} of {entry.quotedMinutes} min</span>
      {entry.customerPhone ? <a href={`tel:${entry.customerPhone}`}><Phone size={16} aria-hidden="true" /> {entry.customerPhone}</a> : null}
      {entry.status === "NOTIFIED" ? <Pill tone="green">Told table is ready</Pill> : null}
      <div className="w-row w-wrap">
        <Btn tone="main" onClick={onSeat}>Seat</Btn>
        {entry.status === "WAITING" ? <Btn onClick={() => act("notify", entry.customerEmail ? "Emailing them now" : "Marked as told")}>{entry.customerEmail ? "Email: ready" : "Told them"}</Btn> : null}
        <Btn onClick={() => act("leave", "Removed from the waitlist")}>Left</Btn>
      </div>
    </article>
  );
}

function BookingList({ bookings, tables, timezone, onOpen }: { bookings: Booking[]; tables: Table[]; timezone: string; onOpen: (booking: Booking) => void }): JSX.Element {
  if (!bookings.length) return <Empty title="No bookings on this day" />;
  return (
    <ul className="w-list">
      {bookings.map((booking) => (
        <li key={booking.id}>
          <button type="button" className="w-list-btn" onClick={() => onOpen(booking)}>
            <b className="w-time">{localParts(new Date(booking.reservationDate), timezone).time}</b>
            <div>
              <strong>{booking.customerName}</strong>
              <small>{booking.partySize} guests, {booking.tableId ? `table ${tables.find((table) => table.id === booking.tableId)?.tableNumber ?? "removed"}` : "no table yet"}{cardNote(booking) ? `, ${cardNote(booking)}` : ""}{booking.notes ? `. ${booking.notes}` : ""}</small>
            </div>
            <Pill tone={bookingState(booking).tone}>{bookingState(booking).label}</Pill>
          </button>
        </li>
      ))}
    </ul>
  );
}

type Drag = { id: string; pointer: number; startX: number; startY: number; dx: number; dy: number; moved: boolean };

function Timeline({ date, now, bookings, tables, onOpen, onNew, onMoved }: {
  date: string;
  now: number;
  bookings: Booking[];
  tables: Table[];
  onOpen: (booking: Booking) => void;
  onNew: (tableId: string, time: string) => void;
  onMoved: () => void;
}): JSX.Element {
  const { restaurant } = useWorkspace();
  const { timezone, openingHours } = restaurant;
  const notice = useNotice();
  const scroller = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  // The browser sends a click after a drag ends; this tells it apart from a tap.
  const dragged = useRef(false);
  const placed = bookings.filter((booking) => tables.some((table) => table.id === booking.tableId));

  const hours = openingHours?.[new Date(`${date}T00:00:00Z`).getUTCDay()];
  const at = (time: string, day = date): number => zonedToUtc(day, time, timezone).getTime();
  const opens = hours && !hours.closed ? at(hours.open) : at("11:00");
  const closes = hours && !hours.closed ? at(hours.close, hours.close <= hours.open ? addDays(date, 1) : date) : at("23:00");
  const HOUR = 60 * MINUTE;
  const first = Math.floor(Math.min(opens, ...placed.map((booking) => Date.parse(booking.reservationDate))) / HOUR) * HOUR;
  const last = Math.ceil(Math.max(closes, ...placed.map((booking) => Date.parse(booking.reservationDate) + booking.durationMinutes * MINUTE)) / HOUR) * HOUR;
  const marks = Array.from({ length: Math.round((last - first) / HOUR) + 1 }, (_, index) => first + index * HOUR);
  const x = (time: number): number => ((time - first) / MINUTE) * PX_PER_MINUTE;
  const width = x(last);
  const showNow = now > first && now < last;

  useEffect(() => {
    const element = scroller.current;
    if (element && showNow) element.scrollLeft = Math.max(0, ((now - first) / MINUTE) * PX_PER_MINUTE - element.clientWidth / 3);
    // Scroll to the current time once per day shown, not as the clock ticks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  function down(event: ReactPointerEvent, booking: Booking): void {
    dragged.current = false;
    if (event.button !== 0 || !["PENDING", "CONFIRMED"].includes(booking.status)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ id: booking.id, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0, moved: false });
  }
  function move(event: ReactPointerEvent): void {
    if (!drag || event.pointerId !== drag.pointer) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    setDrag({ ...drag, dx, dy, moved: drag.moved || Math.hypot(dx, dy) > DRAG_THRESHOLD });
  }
  function drop(booking: Booking, row: number): void {
    const finished = drag;
    setDrag(null);
    if (!finished?.moved) return;
    dragged.current = true;
    const shift = Math.round(finished.dx / PX_PER_MINUTE / SNAP) * SNAP;
    const table = tables[Math.min(tables.length - 1, Math.max(0, row + Math.round(finished.dy / ROW_HEIGHT)))];
    if (!table || (!shift && table.id === booking.tableId)) return;
    const time = new Date(Date.parse(booking.reservationDate) + shift * MINUTE);
    if (table.capacity < booking.partySize) {
      notice.warn(new Error(`Table ${table.tableNumber} only seats ${table.capacity}. Open the booking if you still want to use it.`));
      return;
    }
    void notice.attempt(
      () => send("PATCH", `/reservations/${booking.id}`, { ...(shift ? { reservationTime: time.toISOString() } : {}), tableId: table.id }),
      `${booking.customerName} moved to table ${table.tableNumber}, ${localParts(time, timezone).time}`
    ).then(onMoved);
  }

  return (
    <div className="w-timeline" ref={scroller}>
      <div className="w-tl-inner" style={{ width: LABEL_WIDTH + width }}>
        <div className="w-tl-head" style={{ paddingLeft: LABEL_WIDTH }}>
          {marks.map((mark) => <span key={mark} style={{ left: LABEL_WIDTH + x(mark) }}>{localParts(new Date(mark), timezone).time}</span>)}
        </div>
        {tables.map((table, row) => (
          <div key={table.id} className="w-tl-row" style={{ height: ROW_HEIGHT }}>
            <div className="w-tl-label" style={{ width: LABEL_WIDTH }}><strong>{table.tableNumber}</strong><small>{table.capacity} seats</small></div>
            <button
              type="button"
              className="w-tl-track"
              style={{ width, backgroundSize: `${60 * PX_PER_MINUTE}px 100%` }}
              aria-label={`New booking on table ${table.tableNumber}`}
              onClick={(event) => {
                const offset = event.clientX - event.currentTarget.getBoundingClientRect().left;
                const minutes = event.detail === 0 ? 0 : Math.floor(offset / PX_PER_MINUTE / SNAP) * SNAP;
                onNew(table.id, localParts(new Date(first + minutes * MINUTE), timezone).time);
              }}
            />
            {placed.filter((booking) => booking.tableId === table.id).map((booking) => {
              const active = drag?.id === booking.id && drag.moved ? drag : null;
              const start = Date.parse(booking.reservationDate);
              return (
                <button
                  key={booking.id}
                  type="button"
                  className={`w-tl-booking w-tl-${booking.status.toLowerCase()} ${active ? "w-tl-dragging" : ""}`}
                  style={{
                    left: LABEL_WIDTH + x(start),
                    width: booking.durationMinutes * PX_PER_MINUTE - 4,
                    ...(active ? { transform: `translate(${active.dx}px, ${active.dy}px)` } : {})
                  }}
                  onPointerDown={(event) => down(event, booking)}
                  onPointerMove={move}
                  onPointerUp={() => drop(booking, row)}
                  onPointerCancel={() => setDrag(null)}
                  onClick={() => { if (!dragged.current) onOpen(booking); }}
                >
                  <strong>{booking.customerName}</strong>
                  <small>{localParts(new Date(start), timezone).time}, {booking.partySize} guests, {bookingState(booking).label.toLowerCase()}</small>
                </button>
              );
            })}
          </div>
        ))}
        {showNow ? <div className="w-tl-now" style={{ left: LABEL_WIDTH + x(now) }} aria-hidden="true" /> : null}
      </div>
    </div>
  );
}
