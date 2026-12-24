import { Order, OrderItem, OrderStatus, OrderType, Restaurant } from "@prisma/client";
import { webUrl } from "../common/access";
import { formatMinor } from "../common/money";

type OrderWithItems = Order & { items: OrderItem[] };
type EmailContent = { subject: string; body: string; kind: string };

export function trackingUrl(order: Pick<Order, "trackingToken">): string {
  return `${webUrl()}/order/${order.trackingToken}`;
}

function itemLines(order: OrderWithItems): string {
  const money = (amount: number) => formatMinor(amount, order.currency);
  const lines = order.items.map((item) => {
    const extras = (item.modifiers as Array<{ name: string }> | null)?.map((modifier) => modifier.name).join(", ");
    return `${item.quantity} x ${item.name}${extras ? ` (${extras})` : ""}  ${money(item.unitPrice * item.quantity)}`;
  });
  if (order.discount) lines.push(`Discount  -${money(order.discount)}`);
  if (order.surcharge) lines.push(`Sunday or public holiday surcharge (${order.surchargeRate / 100}%)  ${money(order.surcharge)}`);
  if (order.deliveryFee) lines.push(`Delivery  ${money(order.deliveryFee)}`);
  lines.push(`Total  ${money(order.total)}`);
  return lines.join("\n");
}

export function orderReceivedEmail(order: OrderWithItems, restaurant: Restaurant): EmailContent {
  const payment = order.amountPaid >= order.total ? "Paid online. Thank you." : "Please pay when you receive your order.";
  return {
    kind: "ORDER_RECEIVED",
    subject: `We've got your order #${order.number}`,
    body: `Hi ${order.customerName},\n\nThanks for ordering from ${restaurant.name}. We'll let you know when it's being prepared.\n\n${itemLines(order)}\n\n${payment}\n\nFollow your order: ${trackingUrl(order)}`
  };
}

export function newOrderAlertEmail(order: OrderWithItems): EmailContent {
  return {
    kind: "NEW_ORDER_ALERT",
    subject: `New online order #${order.number}`,
    body: `${order.customerName} (${order.customerPhone ?? "no phone"}) placed a ${order.type.toLowerCase()} order.\n\n${itemLines(order)}\n\nOpen your orders: ${webUrl()}/orders`
  };
}

export function receiptEmail(order: OrderWithItems, restaurant: Restaurant): EmailContent {
  return {
    kind: "RECEIPT",
    subject: `Your receipt from ${restaurant.name} (order #${order.number})`,
    body: `Thanks for your order${order.customerName ? `, ${order.customerName}` : ""}.\n\n${itemLines(order)}\nPaid  ${formatMinor(order.amountPaid, order.currency)}\n\n${[restaurant.name, restaurant.address, restaurant.phone].filter(Boolean).join("\n")}`
  };
}

export function paymentLinkEmail(order: OrderWithItems, restaurant: Restaurant, url: string): EmailContent {
  return {
    kind: "PAYMENT_LINK",
    subject: `Pay for your order at ${restaurant.name}`,
    body: `Your order #${order.number}:\n\n${itemLines(order)}\n\nPay securely by card: ${url}`
  };
}

export function statusEmail(order: OrderWithItems, restaurant: Restaurant): EmailContent | null {
  const greeting = `Hi ${order.customerName ?? "there"},\n\n`;
  const footer = `\n\nFollow your order: ${trackingUrl(order)}`;
  if (order.status === OrderStatus.PREPARING) {
    return {
      kind: "ORDER_ACCEPTED",
      subject: `Order #${order.number} is being prepared`,
      body: `${greeting}${restaurant.name} has accepted your order. It should be ready in about ${restaurant.prepMinutes} minutes.${footer}`
    };
  }
  if (order.status === OrderStatus.READY) {
    const delivery = order.type === OrderType.DELIVERY;
    return {
      kind: "ORDER_READY",
      subject: `Order #${order.number} is ${delivery ? "on its way" : "ready to collect"}`,
      body: `${greeting}${delivery ? "Your order is on its way." : `Your order is ready to collect${restaurant.address ? ` from ${restaurant.address}` : ""}.`}${footer}`
    };
  }
  if (order.status === OrderStatus.CANCELLED) {
    return {
      kind: "ORDER_CANCELLED",
      subject: `Order #${order.number} was cancelled`,
      body: `${greeting}Sorry, your order was cancelled. Anything you paid by card is being refunded.${restaurant.phone ? ` Questions? Call us on ${restaurant.phone}.` : ""}`
    };
  }
  return null;
}
