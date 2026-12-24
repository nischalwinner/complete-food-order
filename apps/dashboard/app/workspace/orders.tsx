"use client";

import { Clock } from "lucide-react";
import { useState } from "react";
import { Btn, Choice, Empty, Input, LoadState, Pill, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { duration, minutesSince, money } from "../lib/format";
import type { Order, OrderStatus } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";
import { useNow } from "./home";
import { orderPlace, PaidPill } from "./order-parts";
import { nextStep } from "./order-sheet";
import { ViewHead } from "./view-head";

const COLUMNS: Array<{ status: OrderStatus; title: string }> = [
  { status: "NEW", title: "New" },
  { status: "PREPARING", title: "Preparing" },
  { status: "READY", title: "Ready" }
];
const LATE_MINUTES = 30;

export function OrderCard({ order, now, onChange }: { order: Order; now: number; onChange: () => void }): JSX.Element {
  const { openOrder, reloadSummary } = useWorkspace();
  const notice = useNotice();
  const [busy, setBusy] = useState(false);
  const age = minutesSince(order.createdAt, now);
  const step = nextStep(order);
  const due = order.total - order.amountPaid;
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);

  async function advance(status: OrderStatus): Promise<void> {
    setBusy(true);
    await notice.attempt(() => send("PATCH", `/orders/${order.id}/status`, { status }));
    onChange();
    await reloadSummary();
    setBusy(false);
  }

  return (
    <article className={`w-card ${order.source === "ONLINE" && order.status === "NEW" ? "w-card-alert" : ""}`}>
      <button type="button" className="w-card-body" onClick={() => openOrder(order.id)}>
        <span className="w-card-top">
          <strong>#{order.number}</strong>
          <span>{orderPlace(order)}</span>
          <span className={age >= LATE_MINUTES ? "w-late" : ""}><Clock size={16} aria-hidden="true" /> {duration(age)}</span>
        </span>
        {order.customerName ? <span>{order.customerName}</span> : null}
        <small>{count} {count === 1 ? "item" : "items"}: {order.items.map((item) => item.name).join(", ")}</small>
        <span className="w-row w-wrap">
          <b>{money(order.total, order.currency)}</b>
          <PaidPill order={order} />
          {order.source === "ONLINE" ? <Pill tone="blue">Online</Pill> : null}
        </span>
      </button>
      {step ? (
        step.status === "COMPLETED" && due > 0
          ? <Btn wide onClick={() => openOrder(order.id)}>Take payment</Btn>
          : <Btn tone={order.status === "NEW" ? "main" : "plain"} wide disabled={busy} onClick={() => void advance(step.status)}>{step.label}</Btn>
      ) : null}
    </article>
  );
}

export function OrdersView(): JSX.Element {
  const { restaurant, canSell, sell, openOrder } = useWorkspace();
  const now = useNow();
  const [scope, setScope] = useState<"open" | "history">("open");
  const [search, setSearch] = useState("");
  const orders = useLoad<Order[]>(`/orders?restaurantId=${restaurant.id}&scope=${scope}`, scope === "open" ? 8000 : 30_000);
  const term = search.trim().toLowerCase().replace(/^#/, "");
  const shown = (orders.data ?? []).filter((order) =>
    !term || String(order.number) === term || order.customerName?.toLowerCase().includes(term) || order.customerPhone?.includes(term)
  );

  return (
    <>
      <ViewHead title="Orders">
        <Choice label="Show" value={scope} options={[{ value: "open", label: "Open" }, { value: "history", label: "Past" }]} onChange={setScope} />
        {canSell ? <Btn tone="main" onClick={() => sell({})}>New order</Btn> : null}
      </ViewHead>
      {!orders.data ? <LoadState error={orders.error} retry={() => void orders.reload()} what="orders" /> : null}
      {orders.data && scope === "open" ? (
        <div className="w-board">
          {COLUMNS.map((column) => {
            const list = shown.filter((order) => order.status === column.status);
            return (
              <section key={column.status} aria-label={column.title}>
                <h2>{column.title} <span>{list.length}</span></h2>
                {list.map((order) => <OrderCard key={order.id} order={order} now={now} onChange={() => void orders.reload()} />)}
                {list.length === 0 ? <p className="w-column-empty">Nothing here</p> : null}
              </section>
            );
          })}
        </div>
      ) : null}
      {orders.data && scope === "history" ? (
        <>
          <Input aria-label="Search past orders" placeholder="Search by order number, name or phone" value={search} onChange={(event) => setSearch(event.target.value)} />
          {shown.length === 0 ? <Empty title="No past orders found" /> : null}
          <ul className="w-list">
            {shown.map((order) => (
              <li key={order.id}>
                <button type="button" className="w-list-btn" onClick={() => openOrder(order.id)}>
                  <b className="w-time">#{order.number}</b>
                  <div>
                    <strong>{order.customerName ?? orderPlace(order)}</strong>
                    <small>{new Date(order.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short", timeZone: restaurant.timezone })}</small>
                  </div>
                  <b>{money(order.total, order.currency)}</b>
                  {order.status === "CANCELLED" ? <Pill tone="red">Cancelled</Pill> : <Pill tone="green">Done</Pill>}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
