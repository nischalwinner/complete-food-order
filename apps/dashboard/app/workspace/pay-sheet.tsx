"use client";

import { Banknote, Check, CreditCard, Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Btn, Choice, Field, Input, MoneyPad, Sheet, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { money } from "../lib/format";
import type { Order } from "../lib/types";
import { useWorkspace } from "./context";

type Method = "CASH" | "CARD_TERMINAL" | "LINK";
const NOTES = [500, 1000, 2000, 5000, 10_000];
const TIP_RATES = [0, 5, 10, 15];

/** The likely amounts a guest hands over: the exact sum, then the next notes up. */
export function cashSuggestions(due: number): number[] {
  const rounded = NOTES.map((note) => Math.ceil(due / note) * note);
  return Array.from(new Set([due, ...rounded])).sort((a, b) => a - b).slice(0, 5);
}

export function PaySheet({ order, onChange, onClose }: { order: Order; onChange: (order: Order) => void; onClose: () => void }): JSX.Element {
  const { summary, reloadSummary } = useWorkspace();
  const notice = useNotice();
  const due = order.total - order.amountPaid;
  const [method, setMethod] = useState<Method>("CARD_TERMINAL");
  const [people, setPeople] = useState(1);
  const [custom, setCustom] = useState<number | null>(null);
  const [tip, setTip] = useState(0);
  const [tendered, setTendered] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [change, setChange] = useState<number | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [email, setEmail] = useState(order.customerEmail ?? "");
  const show = (amount: number): string => money(amount, order.currency);

  const amount = custom ?? Math.min(due, Math.ceil(due / people));
  const toPay = amount + tip;
  const received = tendered ?? toPay;
  const paid = due <= 0;

  // While a payment link is open, keep asking whether the guest has paid.
  useEffect(() => {
    if (!link || paid) return undefined;
    const timer = window.setInterval(() => {
      void send<Order>("POST", `/orders/${order.id}/payment-check`).then(onChange, () => undefined);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [link, paid, order.id, onChange]);

  async function take(): Promise<void> {
    setBusy(true);
    await notice.attempt(async () => {
      const result = await send<{ change: number; order: Order }>("POST", `/orders/${order.id}/payments`, {
        method,
        amount,
        ...(tip ? { tip } : {}),
        ...(method === "CASH" ? { tendered: received } : {})
      });
      setChange(result.change);
      setTip(0);
      setCustom(null);
      setTendered(null);
      setPeople((current) => Math.max(1, current - 1));
      onChange(result.order);
      await reloadSummary();
    });
    setBusy(false);
  }

  async function createLink(): Promise<void> {
    setBusy(true);
    await notice.attempt(async () => {
      const result = await send<{ url: string; email: { status: string } | null }>("POST", `/orders/${order.id}/payment-link`, email ? { email } : {});
      setLink(result.url);
      if (result.email) {
        if (result.email.status === "SENT") notice.say(`Payment link sent to ${email}`);
        else notice.warn(new Error("The link is ready, but the email couldn't be sent. Show it to the guest instead."));
      }
    });
    setBusy(false);
  }

  async function sendReceipt(): Promise<void> {
    setBusy(true);
    await notice.attempt(async () => {
      const result = await send<{ status: string }>("POST", `/orders/${order.id}/receipt`, { email });
      if (result.status !== "SENT") throw new Error("The receipt couldn't be sent. Check email settings under More, Emails.");
      notice.say(`Receipt sent to ${email}`);
    });
    setBusy(false);
  }

  if (paid) {
    return (
      <Sheet title={`Order #${order.number}`} onClose={onClose} footer={<Btn tone="main" size="large" wide onClick={onClose}>Done</Btn>}>
        <div className="w-paid">
          <span className="w-paid-mark"><Check size={48} aria-hidden="true" /></span>
          <h3>Paid {show(order.total)}</h3>
          {change ? <p className="w-change">Change <strong>{show(change)}</strong></p> : null}
        </div>
        <Field label="Email a receipt">
          <div className="w-row">
            <Input type="email" inputMode="email" autoComplete="off" value={email} placeholder="guest@example.com" onChange={(event) => setEmail(event.target.value)} />
            <Btn disabled={busy || !email} onClick={() => void sendReceipt()}>Send</Btn>
          </div>
        </Field>
      </Sheet>
    );
  }

  return (
    <Sheet
      wide
      title={`Order #${order.number}: ${show(due)} to pay`}
      onClose={onClose}
      footer={
        method === "LINK" ? (
          <Btn tone="main" size="large" wide disabled={busy} onClick={() => void createLink()}>{link ? "Make a new link" : `Create link for ${show(due)}`}</Btn>
        ) : (
          <Btn tone="main" size="large" wide disabled={busy || amount <= 0 || amount > due || (method === "CASH" && received < toPay)} onClick={() => void take()}>
            {method === "CASH" ? `Take ${show(toPay)} cash` : `Card approved: ${show(toPay)}`}
          </Btn>
        )
      }
    >
      <div className="w-methods" role="group" aria-label="How they're paying">
        <button type="button" aria-pressed={method === "CARD_TERMINAL"} onClick={() => setMethod("CARD_TERMINAL")}><CreditCard size={28} aria-hidden="true" />Card</button>
        <button type="button" aria-pressed={method === "CASH"} onClick={() => setMethod("CASH")}><Banknote size={28} aria-hidden="true" />Cash</button>
        {summary?.onlinePaymentsAvailable ? (
          <button type="button" aria-pressed={method === "LINK"} onClick={() => setMethod("LINK")}><Link2 size={28} aria-hidden="true" />Pay by phone</button>
        ) : null}
      </div>

      {method === "LINK" ? (
        <>
          <Field label="Guest's email (optional)" hint="We'll email the link, or you can show it on this screen.">
            <Input type="email" inputMode="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} />
          </Field>
          {link ? (
            <div className="w-callout" role="status">
              <strong>Waiting for the guest to pay…</strong>
              <a href={link} target="_blank" rel="noreferrer">Open the payment page</a>
            </div>
          ) : null}
        </>
      ) : (
        <div className="w-split">
          <div>
            <h3 className="w-label">Split the bill</h3>
            <Choice
              label="Split the bill"
              value={custom === null ? people : 0}
              options={[{ value: 1, label: "Full" }, { value: 2, label: "÷ 2" }, { value: 3, label: "÷ 3" }, { value: 4, label: "÷ 4" }, { value: 0, label: "Other" }]}
              onChange={(value) => {
                setTendered(null);
                setCustom(value === 0 ? 0 : null);
                if (value) setPeople(value);
              }}
            />
            <h3 className="w-label">Tip</h3>
            <Choice
              label="Tip"
              value={tip}
              options={Array.from(new Map(TIP_RATES.map((rate) => {
                const value = Math.round((amount * rate) / 100);
                return [value, { value, label: rate ? `${rate}%` : "None" }] as const;
              })).values())}
              onChange={(value) => {
                setTip(value);
                setTendered(null);
              }}
            />
            {method === "CASH" ? (
              <>
                <h3 className="w-label">Cash received</h3>
                <div className="w-choice">
                  {cashSuggestions(toPay).map((value) => (
                    <button key={value} type="button" aria-pressed={received === value} onClick={() => setTendered(value)}>{show(value)}</button>
                  ))}
                </div>
                <p className="w-change">{received >= toPay ? <>Change <strong>{show(received - toPay)}</strong></> : <>Still short by <strong>{show(toPay - received)}</strong></>}</p>
              </>
            ) : (
              <p className="w-callout">Charge <strong>{show(toPay)}</strong> on your card machine, then confirm here once it&apos;s approved.</p>
            )}
            {change ? <p className="w-change">Last payment: give <strong>{show(change)}</strong> change</p> : null}
          </div>
          {custom !== null ? (
            <MoneyPad label="Amount to pay now" value={custom} currency={order.currency} onChange={(value) => { setCustom(value); setTip(0); setTendered(null); }} />
          ) : method === "CASH" ? (
            <MoneyPad label="Cash received" value={tendered ?? 0} currency={order.currency} onChange={setTendered} />
          ) : null}
        </div>
      )}
    </Sheet>
  );
}
