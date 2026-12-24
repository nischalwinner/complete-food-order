"use client";

import { Mail, MapPin, Phone, Printer } from "lucide-react";
import { useCallback, useState } from "react";
import { Btn, Field, Input, LoadState, MoneyInput, Pill, Sheet, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { money } from "../lib/format";
import { METHOD_LABEL, type Order, type OrderStatus } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";
import { OrderLines, orderPlace, PaidPill, Totals } from "./order-parts";
import { PaySheet } from "./pay-sheet";

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Waiting for payment", NEW: "New", PREPARING: "Preparing", READY: "Ready", COMPLETED: "Done", CANCELLED: "Cancelled"
};

export function nextStep(order: Order): { status: OrderStatus; label: string } | null {
  if (order.status === "NEW") return { status: "PREPARING", label: order.source === "ONLINE" ? "Accept order" : "Start preparing" };
  if (order.status === "PREPARING") return { status: "READY", label: order.type === "DELIVERY" ? "Out for delivery" : "Mark ready" };
  if (order.status === "READY") return { status: "COMPLETED", label: "Finish order" };
  return null;
}

export function OrderSheet({ id, onClose }: { id: string; onClose: () => void }): JSX.Element {
  const { isManager, canSell, sell, reloadSummary } = useWorkspace();
  const notice = useNotice();
  const loaded = useLoad<Order>(`/orders/${id}`, 10_000);
  const [paying, setPaying] = useState(false);
  const [discounting, setDiscounting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState(false);
  const { setData } = loaded;
  const order = loaded.data;
  const update = useCallback((next: Order) => setData(next), [setData]);

  if (!order) return <Sheet title="Order" onClose={onClose}><LoadState error={loaded.error} retry={() => void loaded.reload()} what="this order" /></Sheet>;

  const run = async (action: () => Promise<Order>, done?: string): Promise<boolean> => {
    setBusy(true);
    const worked = await notice.attempt(async () => {
      setData(await action());
      await reloadSummary();
    }, done);
    if (!worked) await loaded.reload();
    setBusy(false);
    return worked;
  };
  const open = ["NEW", "PREPARING", "READY"].includes(order.status);
  const due = order.total - order.amountPaid;
  const step = nextStep(order);
  const settled = order.payments.filter((payment) => payment.state === "SUCCEEDED" || payment.state === "REFUNDED");

  async function cancel(current: Order): Promise<void> {
    const worked = await run(async () => {
      for (const payment of current.payments.filter((item) => item.state === "SUCCEEDED")) {
        await send("POST", `/orders/${id}/payments/${payment.id}/refund`);
      }
      return send<Order>("PATCH", `/orders/${id}/status`, { status: "CANCELLED" });
    }, "Order cancelled");
    if (worked) setCancelling(false);
  }

  return (
    <>
      <Sheet
        title={<>Order #{order.number} <Pill tone={order.status === "READY" ? "green" : order.status === "NEW" ? "blue" : "grey"}>{STATUS_LABEL[order.status]}</Pill></>}
        onClose={onClose}
        footer={open ? (
          <>
            {due > 0 && canSell ? <Btn tone={order.status === "READY" ? "main" : "plain"} size="large" onClick={() => setPaying(true)}>Take payment</Btn> : null}
            {step && !(step.status === "COMPLETED" && due > 0) ? (
              <Btn tone="main" size="large" disabled={busy} onClick={() => void run(() => send("PATCH", `/orders/${id}/status`, { status: step.status }))}>{step.label}</Btn>
            ) : null}
          </>
        ) : null}
      >
        <div className="w-row w-wrap">
          <Pill>{orderPlace(order)}</Pill>
          {order.source === "ONLINE" ? <Pill tone="blue">Online</Pill> : null}
          {order.status === "CANCELLED" ? null : <PaidPill order={order} />}
        </div>
        {order.customerName || order.customerPhone || order.customerEmail ? (
          <div className="w-contact">
            {order.customerName ? <strong>{order.customerName}</strong> : null}
            {order.customerPhone ? <a href={`tel:${order.customerPhone}`}><Phone size={18} aria-hidden="true" /> {order.customerPhone}</a> : null}
            {order.customerEmail ? <span><Mail size={18} aria-hidden="true" /> {order.customerEmail}</span> : null}
            {order.deliveryAddress ? <span><MapPin size={18} aria-hidden="true" /> {order.deliveryAddress}</span> : null}
          </div>
        ) : null}
        {order.notes ? <p className="w-note">{order.notes}</p> : null}
        <OrderLines order={order} />
        <Totals order={order} />

        {settled.length ? (
          <section>
            <h3 className="w-label">Payments</h3>
            <ul className="w-list">
              {settled.map((payment) => (
                <li key={payment.id}>
                  <div>
                    <strong>{METHOD_LABEL[payment.method]} {money(payment.amount, order.currency)}</strong>
                    <small>{payment.state === "REFUNDED" ? "Refunded" : payment.tip ? `plus ${money(payment.tip, order.currency)} tip` : "Paid"}</small>
                  </div>
                  {payment.state === "SUCCEEDED" && isManager ? (
                    <RefundButton
                      label={money(payment.amount + payment.tip, order.currency)}
                      byHand={payment.method !== "CARD_ONLINE"}
                      disabled={busy}
                      onRefund={() => void run(() => send("POST", `/orders/${id}/payments/${payment.id}/refund`), "Refund recorded")}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="w-row w-wrap w-noprint">
          {open && canSell ? <Btn onClick={() => sell({ orderId: id })}>Add items</Btn> : null}
          {open && isManager ? <Btn onClick={() => setDiscounting(true)}>{order.discount ? "Change discount" : "Discount"}</Btn> : null}
          <Btn onClick={() => window.print()}><Printer size={20} aria-hidden="true" /> Print</Btn>
          {open && (order.amountPaid === 0 || isManager) ? <Btn tone="danger" onClick={() => setCancelling(true)}>Cancel order</Btn> : null}
        </div>
      </Sheet>
      {paying ? <PaySheet order={order} onChange={update} onClose={() => setPaying(false)} /> : null}
      {discounting ? (
        <DiscountSheet order={order} busy={busy} onClose={() => setDiscounting(false)} onSave={(amount, reason) => {
          void run(() => send("PATCH", `/orders/${id}/discount`, { amount, ...(reason ? { reason } : {}) }), amount ? "Discount added" : "Discount removed").then((worked) => {
            if (worked) setDiscounting(false);
          });
        }} />
      ) : null}
      {cancelling ? (
        <Sheet title={`Cancel order #${order.number}?`} onClose={() => setCancelling(false)} footer={
          <>
            <Btn size="large" onClick={() => setCancelling(false)}>Keep order</Btn>
            <Btn tone="danger" size="large" disabled={busy} onClick={() => void cancel(order)}>{order.amountPaid ? "Refund and cancel" : "Cancel order"}</Btn>
          </>
        }>
          <p>
            {order.amountPaid
              ? `${money(order.amountPaid, order.currency)} will be marked as refunded. Online card payments go back automatically. Give back cash and card-machine payments yourself.`
              : "The kitchen will stop seeing this order."}
            {order.customerEmail && order.type !== "DINE_IN" ? " The guest will get an email." : ""}
          </p>
        </Sheet>
      ) : null}
    </>
  );
}

function RefundButton({ label, byHand, disabled, onRefund }: { label: string; byHand: boolean; disabled: boolean; onRefund: () => void }): JSX.Element {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Btn disabled={disabled} onClick={() => setAsking(true)}>Refund</Btn>
      {asking ? (
        <Sheet title={`Refund ${label}?`} onClose={() => setAsking(false)} footer={
          <>
            <Btn size="large" onClick={() => setAsking(false)}>Go back</Btn>
            <Btn tone="danger" size="large" onClick={() => { setAsking(false); onRefund(); }}>Refund {label}</Btn>
          </>
        }>
          <p>{byHand ? "Give the money back from the till or on your card machine. This records the refund." : "The money goes back to the guest's card."}</p>
        </Sheet>
      ) : null}
    </>
  );
}

function DiscountSheet({ order, busy, onSave, onClose }: { order: Order; busy: boolean; onSave: (amount: number, reason: string) => void; onClose: () => void }): JSX.Element {
  const [amount, setAmount] = useState(order.discount);
  // Remounts the text box when a percentage is tapped, so it shows the new amount.
  const [preset, setPreset] = useState(0);
  const [reason, setReason] = useState(order.discountReason ?? "");
  const percent = (rate: number): number => Math.round((order.subtotal * rate) / 100);
  return (
    <Sheet title="Discount" onClose={onClose} footer={
      <>
        {order.discount ? <Btn size="large" disabled={busy} onClick={() => onSave(0, "")}>Remove</Btn> : null}
        <Btn tone="main" size="large" disabled={busy || amount > order.subtotal} onClick={() => onSave(amount, reason)}>Take off {money(amount, order.currency)}</Btn>
      </>
    }>
      <div className="w-choice">
        {[5, 10, 20, 50, 100].map((rate) => (
          <button key={rate} type="button" aria-pressed={amount === percent(rate)} onClick={() => { setAmount(percent(rate)); setPreset(rate); }}>{rate}%</button>
        ))}
      </div>
      <Field label="Or an amount"><MoneyInput key={preset} value={amount} currency={order.currency} onChange={setAmount} /></Field>
      <Field label="Reason (optional)"><Input value={reason} maxLength={100} onChange={(event) => setReason(event.target.value)} /></Field>
    </Sheet>
  );
}
