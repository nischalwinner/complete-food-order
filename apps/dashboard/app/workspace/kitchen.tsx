"use client";

import { Btn, Empty, LoadState, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { duration, minutesSince } from "../lib/format";
import type { Order } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";
import { useNow } from "./home";
import { OrderLines, orderPlace } from "./order-parts";
import { nextStep } from "./order-sheet";
import { ViewHead } from "./view-head";

const WARN_MINUTES = 15;
const LATE_MINUTES = 25;

export function KitchenView(): JSX.Element {
  const { restaurant, reloadSummary } = useWorkspace();
  const notice = useNotice();
  const now = useNow(15_000);
  const orders = useLoad<Order[]>(`/orders?restaurantId=${restaurant.id}`, 6000);
  const queue = (orders.data ?? []).filter((order) => order.status === "NEW" || order.status === "PREPARING");

  return (
    <>
      <ViewHead title="Kitchen" note={orders.data ? `${queue.length} to make, oldest first` : undefined} />
      {!orders.data ? <LoadState error={orders.error} retry={() => void orders.reload()} what="kitchen orders" /> : null}
      {orders.data && queue.length === 0 ? <Empty title="All caught up">New orders appear here on their own.</Empty> : null}
      <div className="w-tickets">
        {queue.map((order) => {
          const age = minutesSince(order.createdAt, now);
          const step = nextStep(order);
          return (
            <article key={order.id} className={`w-kitchen-card ${age >= LATE_MINUTES ? "w-kitchen-late" : age >= WARN_MINUTES ? "w-kitchen-warn" : ""}`}>
              <header><strong>#{order.number}</strong><span>{orderPlace(order)}</span><b>{duration(age)}</b></header>
              <OrderLines order={order} prices={false} />
              {order.notes ? <p className="w-note">{order.notes}</p> : null}
              {step ? (
                <Btn tone={order.status === "PREPARING" ? "main" : "plain"} size="large" wide onClick={() => {
                  void notice.attempt(() => send("PATCH", `/orders/${order.id}/status`, { status: step.status })).then(() => {
                    void orders.reload();
                    void reloadSummary();
                  });
                }}>{order.status === "PREPARING" ? "Ready" : "Start"}</Btn>
              ) : null}
            </article>
          );
        })}
      </div>
    </>
  );
}
