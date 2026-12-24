import { Pill } from "../kit/kit";
import { money } from "../lib/format";
import { type Order, ORDER_TYPE_LABEL, tableLabel } from "../lib/types";

export function orderPlace(order: Order): string {
  return order.table ? tableLabel(order.table) : ORDER_TYPE_LABEL[order.type];
}

export function PaidPill({ order }: { order: Order }): JSX.Element {
  if (order.amountPaid >= order.total) return <Pill tone="green">Paid</Pill>;
  return <Pill tone="amber">{money(order.total - order.amountPaid, order.currency)} to pay</Pill>;
}

export function OrderLines({ order, prices = true }: { order: Order; prices?: boolean }): JSX.Element {
  return (
    <ul className="w-lines">
      {order.items.map((item) => (
        <li key={item.id}>
          <b>{item.quantity}</b>
          <div>
            {item.name}
            {item.modifiers?.length ? <small>{item.modifiers.map((modifier) => modifier.name).join(", ")}</small> : null}
            {item.notes ? <small className="w-note">{item.notes}</small> : null}
          </div>
          {prices ? <span>{money(item.unitPrice * item.quantity, order.currency)}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export function Totals({ order }: { order: Order }): JSX.Element {
  const show = (amount: number): string => money(amount, order.currency);
  return (
    <dl className="w-totals">
      <div><dt>Subtotal</dt><dd>{show(order.subtotal)}</dd></div>
      {order.discount ? <div><dt>Discount{order.discountReason ? ` (${order.discountReason})` : ""}</dt><dd>−{show(order.discount)}</dd></div> : null}
      {order.surcharge ? <div><dt>Sunday/holiday surcharge {order.surchargeRate / 100}%</dt><dd>{show(order.surcharge)}</dd></div> : null}
      {order.deliveryFee ? <div><dt>Delivery</dt><dd>{show(order.deliveryFee)}</dd></div> : null}
      <div className="w-total"><dt>Total</dt><dd>{show(order.total)}</dd></div>
      {order.amountPaid && order.amountPaid < order.total ? <div><dt>Left to pay</dt><dd>{show(order.total - order.amountPaid)}</dd></div> : null}
    </dl>
  );
}
