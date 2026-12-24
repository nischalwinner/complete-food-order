"use client";

import Link from "next/link";
import { useState } from "react";
import "../../guest/guest.css";
import { goToPayment, useEmbed } from "../../guest/embed";
import type { TrackedOrder } from "../../guest/guest";
import { Btn, LoadState, NoticeProvider, useNotice } from "../../kit/kit";
import { send } from "../../lib/api";
import { money } from "../../lib/format";
import { useLoad } from "../../lib/use-load";

const STAGES = ["NEW", "PREPARING", "READY", "COMPLETED"] as const;

export default function TrackPage({ params }: { params: { token: string } }): JSX.Element {
  const path = `/public/orders/${encodeURIComponent(params.token)}`;
  useEmbed();
  const loaded = useLoad<TrackedOrder>(path, 8000);
  return (
    <NoticeProvider>
      <main className="g-page">
        {loaded.data ? <Tracked order={loaded.data} path={path} /> : <LoadState error={loaded.error} retry={() => void loaded.reload()} what="your order" />}
      </main>
    </NoticeProvider>
  );
}

function Tracked({ order, path }: { order: TrackedOrder; path: string }): JSX.Element {
  const notice = useNotice();
  const [busy, setBusy] = useState(false);
  const { restaurant } = order;
  const show = (amount: number): string => money(amount, order.currency);
  const stage = STAGES.indexOf(order.status as (typeof STAGES)[number]);
  const delivery = order.type === "DELIVERY";
  const labels = ["Order received", "Being prepared", delivery ? "On its way" : order.type === "TAKEAWAY" ? "Ready to collect" : "Ready", delivery ? "Delivered" : "Finished"];
  const due = order.total - order.amountPaid;

  async function pay(): Promise<void> {
    setBusy(true);
    const worked = await notice.attempt(async () => goToPayment((await send<{ checkoutUrl: string }>("POST", `${path}/pay`)).checkoutUrl));
    if (!worked) setBusy(false);
  }

  return (
    <>
      <header className="g-head"><div className="g-width"><div><h1>{restaurant.name}</h1><p>{restaurant.address ? <span>{restaurant.address}</span> : null}{restaurant.phone ? <a href={`tel:${restaurant.phone.replace(/\s/g, "")}`}>{restaurant.phone}</a> : null}</p></div></div></header>
      <div className="g-width">
        <section className="g-book">
          <h2>Order #{order.number}</h2>
          {order.status === "PENDING_PAYMENT" ? (
            <div className="w-callout w-callout-warn"><p><strong>This order isn&apos;t paid yet.</strong> The restaurant will start once your card payment goes through.</p><Btn tone="main" size="large" wide disabled={busy} onClick={() => void pay()}>Pay {show(due)}</Btn></div>
          ) : order.status === "CANCELLED" ? (
            <p className="w-callout w-callout-warn"><strong>This order was cancelled.</strong> {restaurant.phone ? `Call ${restaurant.phone} if you have a question.` : ""}</p>
          ) : (
            <ol className="g-steps" aria-live="polite">{labels.map((label, index) => <li key={label} data-done={index <= stage} aria-current={index === stage ? "step" : undefined}>{label}</li>)}</ol>
          )}
          {order.status === "NEW" ? <p>Orders usually take about {restaurant.prepMinutes} minutes. This page updates on its own.</p> : null}
          <ul className="w-lines">
            {order.items.map((item, index) => (
              <li key={index}><b>{item.quantity}</b><div>{item.name}{item.modifiers?.length ? <small>{item.modifiers.map((modifier) => modifier.name).join(", ")}</small> : null}{item.notes ? <small>{item.notes}</small> : null}</div><span>{show(item.unitPrice * item.quantity)}</span></li>
            ))}
          </ul>
          <dl className="w-totals">
            {order.discount ? <div><dt>Discount</dt><dd>−{show(order.discount)}</dd></div> : null}
            {order.surcharge ? <div><dt>Surcharge {order.surchargeRate / 100}%</dt><dd>{show(order.surcharge)}</dd></div> : null}
            {order.deliveryFee ? <div><dt>Delivery</dt><dd>{show(order.deliveryFee)}</dd></div> : null}
            <div className="w-total"><dt>Total</dt><dd>{show(order.total)}</dd></div>
          </dl>
          {order.status !== "CANCELLED" && order.status !== "PENDING_PAYMENT" ? <p>{due <= 0 ? "Paid. Thank you!" : `${show(due)} to pay when you ${delivery ? "receive" : "collect"} it.`}</p> : null}
          <Link className="w-btn w-btn-plain" href={`/r/${restaurant.slug}`}>Back to the menu</Link>
        </section>
      </div>
    </>
  );
}
