"use client";

import { CalendarPlus, ShoppingBag, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { Btn, Empty, LoadState, Pill } from "../kit/kit";
import { addDays, dayLabel, localParts, money, zonedToUtc } from "../lib/format";
import type { Booking, Order, Table } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { BookingSheet, type BookingDraft, WaitlistAdd } from "./booking-sheets";
import { useWorkspace } from "./context";
import { OrderCard } from "./orders";

export function useNow(everyMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs]);
  return now;
}

export function HomeView(): JSX.Element {
  const { restaurant, summary, isManager, sell, go } = useWorkspace();
  const { timezone, currency, id } = restaurant;
  const now = useNow();
  const today = localParts(new Date(now), timezone).date;
  const from = zonedToUtc(today, "00:00", timezone).toISOString();
  const to = zonedToUtc(addDays(today, 1), "00:00", timezone).toISOString();
  const orders = useLoad<Order[]>(`/orders?restaurantId=${id}`, 10_000);
  const bookings = useLoad<Booking[]>(`/reservations?restaurantId=${id}&from=${from}&to=${to}`, 20_000);
  const tables = useLoad<Table[]>(`/tables?restaurantId=${id}`, 20_000);
  const [booking, setBooking] = useState<BookingDraft | null>(null);
  const [waiting, setWaiting] = useState(false);

  const upcoming = (bookings.data ?? []).filter((entry) => entry.status === "PENDING" || entry.status === "CONFIRMED").slice(0, 6);
  const free = tables.data?.filter((table) => table.status === "AVAILABLE").length;
  const takings = summary ? summary.takings.cash + summary.takings.cardTerminal + summary.takings.cardOnline : null;

  return (
    <div className="w-home">
      <header className="w-home-head">
        <div>
          <h1>{restaurant.name}</h1>
          <p>{new Date(now).toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: timezone })}</p>
        </div>
        <dl className="w-figures">
          {isManager ? <div><dt>Taken today</dt><dd>{takings === null ? "–" : money(takings, currency)}</dd></div> : null}
          <div><dt>Orders today</dt><dd>{summary?.ordersToday ?? "–"}</dd></div>
          <div><dt>Guests booked</dt><dd>{summary?.guestsToday ?? "–"}</dd></div>
          <div><dt>Free tables</dt><dd>{free ?? "–"}{tables.data ? <small> of {tables.data.length}</small> : null}</dd></div>
        </dl>
      </header>

      {summary?.surchargeRate ? <p className="w-callout">Today&apos;s orders include a {summary.surchargeRate / 100}% Sunday or public holiday surcharge.</p> : null}

      <div className="w-actions">
        <button type="button" className="w-action w-action-main" onClick={() => sell({})}><ShoppingBag size={34} aria-hidden="true" />New order</button>
        <button type="button" className="w-action" onClick={() => setBooking({ date: today })}><CalendarPlus size={34} aria-hidden="true" />New booking</button>
        <button type="button" className="w-action" onClick={() => setWaiting(true)}><UserPlus size={34} aria-hidden="true" />Add to waitlist</button>
      </div>

      <div className="w-home-cols">
        <section>
          <div className="w-section-head"><h2>Open orders</h2><Btn tone="quiet" onClick={() => go("orders")}>See all</Btn></div>
          {!orders.data ? <LoadState error={orders.error} retry={() => void orders.reload()} what="orders" /> : null}
          {orders.data?.length === 0 ? <Empty title="No open orders" /> : null}
          <div className="w-cards">{orders.data?.slice(0, 6).map((order) => <OrderCard key={order.id} order={order} now={now} onChange={() => void orders.reload()} />)}</div>
        </section>
        <section>
          <div className="w-section-head"><h2>Next bookings</h2><Btn tone="quiet" onClick={() => go("bookings")}>See all</Btn></div>
          {!bookings.data ? <LoadState error={bookings.error} retry={() => void bookings.reload()} what="bookings" /> : null}
          {bookings.data && !upcoming.length ? <Empty title={`No more bookings ${dayLabel(today, today).toLowerCase()}`} /> : null}
          <ul className="w-list">
            {upcoming.map((entry) => (
              <li key={entry.id}>
                <button type="button" className="w-list-btn" onClick={() => setBooking({ booking: entry, date: today })}>
                  <b className="w-time">{localParts(new Date(entry.reservationDate), timezone).time}</b>
                  <div>
                    <strong>{entry.customerName}</strong>
                    <small>{entry.partySize} guests{entry.tableId ? `, table ${tables.data?.find((table) => table.id === entry.tableId)?.tableNumber ?? "?"}` : ", no table yet"}</small>
                  </div>
                  {entry.status === "PENDING" ? <Pill tone="amber">To confirm</Pill> : null}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {booking ? <BookingSheet draft={booking} tables={tables.data ?? []} onSaved={() => { void bookings.reload(); void tables.reload(); }} onClose={() => setBooking(null)} /> : null}
      {waiting ? <WaitlistAdd onAdded={() => go("bookings")} onClose={() => setWaiting(false)} /> : null}
    </div>
  );
}
