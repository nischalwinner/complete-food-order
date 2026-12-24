"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import "../../guest/guest.css";
import type { GuestItem, GuestRestaurant } from "../../guest/guest";
import { goToPayment } from "../../guest/embed";
import { GuestHead } from "../../guest/guest-head";
import { Btn, Choice, Empty, Field, Input, LoadState, NoticeProvider, Sheet, Stepper, useNotice } from "../../kit/kit";
import { send } from "../../lib/api";
import { localId, money } from "../../lib/format";
import { useLoad } from "../../lib/use-load";

type Line = { key: string; itemId: string; name: string; unitPrice: number; quantity: number; modifierIds: string[]; extras: string[]; notes: string };

export default function OrderPage({ params }: { params: { slug: string } }): JSX.Element {
  const loaded = useLoad<GuestRestaurant>(`/public/restaurants/${encodeURIComponent(params.slug)}`, 60_000);
  return (
    <NoticeProvider>
      <main className="g-page">
        {loaded.data ? <Ordering restaurant={loaded.data} /> : <LoadState error={loaded.error} retry={() => void loaded.reload()} what="the menu" />}
      </main>
    </NoticeProvider>
  );
}

function Ordering({ restaurant }: { restaurant: GuestRestaurant }): JSX.Element {
  const { currency } = restaurant;
  const [lines, setLines] = useState<Line[]>([]);
  const [chosen, setChosen] = useState<GuestItem | null>(null);
  const [basketOpen, setBasketOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const storageKey = `basket:${restaurant.slug}`;
  const [restored, setRestored] = useState(false);
  const items = restaurant.categories.flatMap((category) => category.items);

  useEffect(() => {
    document.title = `Order from ${restaurant.name}`;
  }, [restaurant.name]);
  useEffect(() => {
    // Storage can be blocked inside another website. The basket then lasts until the page closes.
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(storageKey) ?? "[]") as Line[];
      setLines(saved);
    } catch {
      setLines([]);
    }
    setRestored(true);
  }, [storageKey]);
  useEffect(() => {
    if (!restored) return;
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(lines));
    } catch {
      // The basket still works without being saved.
    }
  }, [restored, lines, storageKey]);

  const current = lines.filter((line) => items.some((item) => item.id === line.itemId));
  const subtotal = current.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const count = current.reduce((sum, line) => sum + line.quantity, 0);
  const canOrder = restaurant.orderingEnabled && restaurant.isOpen;

  const basket = (
    <>
      {current.length === 0 ? <Empty title="Your order is empty">Choose a dish to start.</Empty> : null}
      {current.map((line) => (
        <div key={line.key} className="w-ticket-line">
          <div>
            <strong>{line.name}</strong>
            {line.extras.length ? <small>{line.extras.join(", ")}</small> : null}
            {line.notes ? <small>{line.notes}</small> : null}
            <div>{money(line.unitPrice * line.quantity, currency)}</div>
          </div>
          {line.quantity > 1
            ? <Stepper label={line.name} value={line.quantity} max={20} onChange={(quantity) => setLines(lines.map((entry) => (entry.key === line.key ? { ...entry, quantity } : entry)))} />
            : <div className="w-row">
                <Btn aria-label={`Remove ${line.name}`} onClick={() => setLines(lines.filter((entry) => entry.key !== line.key))}><Trash2 size={18} aria-hidden="true" /></Btn>
                <Btn aria-label={`Add another ${line.name}`} onClick={() => setLines(lines.map((entry) => (entry.key === line.key ? { ...entry, quantity: 2 } : entry)))}><Plus size={18} aria-hidden="true" /></Btn>
              </div>}
        </div>
      ))}
      {current.length ? (
        <>
          <dl className="w-totals"><div className="w-total"><dt>Subtotal</dt><dd>{money(subtotal, currency)}</dd></div></dl>
          {subtotal < restaurant.minimumOrder ? <p>The minimum order is {money(restaurant.minimumOrder, currency)}.</p> : null}
          <Btn tone="main" size="large" wide disabled={!canOrder || subtotal < restaurant.minimumOrder} onClick={() => { setBasketOpen(false); setCheckout(true); }}>Continue</Btn>
        </>
      ) : null}
    </>
  );

  return (
    <>
      <GuestHead restaurant={restaurant} page="order" />
      <div className="g-width">
        {!restaurant.orderingEnabled ? <p className="w-callout w-callout-warn g-notice">Online ordering is off right now. Call us to order.</p>
          : !restaurant.isOpen ? <p className="w-callout w-callout-warn g-notice">We&apos;re closed right now. You can look at the menu and order when we open.</p> : null}
        {restaurant.surchargeRate ? <p className="w-callout g-notice">A surcharge of {restaurant.surchargeRate / 100}% applies today.</p> : null}
        <div className="g-order">
          <div>
            <nav className="g-cats" aria-label="Menu sections">
              {restaurant.categories.map((category) => <a key={category.id} href={`#${category.id}`}>{category.name}</a>)}
            </nav>
            {restaurant.categories.length === 0 ? <Empty title="The menu isn't ready yet">Please call us to order.</Empty> : null}
            {restaurant.categories.map((category) => (
              <section key={category.id} id={category.id} className="g-section">
                <h2>{category.name}</h2>
                {category.description ? <p>{category.description}</p> : null}
                <div className="g-items">
                  {category.items.map((item) => (
                    <button key={item.id} type="button" className="g-item" disabled={!restaurant.orderingEnabled} onClick={() => setChosen(item)}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- owners link photos from any address */}
                      {item.imageUrl ? <img src={item.imageUrl} alt="" loading="lazy" /> : null}
                      <div><strong>{item.name}</strong>{item.description ? <p>{item.description}</p> : null}<b>{money(item.price, currency)}</b></div>
                      <span className="g-plus"><Plus size={22} aria-hidden="true" /></span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <aside className="g-basket" aria-label="Your order"><h2>Your order</h2>{basket}</aside>
        </div>
      </div>
      {count ? <Btn tone="main" size="large" className="g-basket-bar" onClick={() => setBasketOpen(true)}><span>View order ({count})</span><span>{money(subtotal, currency)}</span></Btn> : null}
      {basketOpen ? <Sheet title="Your order" onClose={() => setBasketOpen(false)}>{basket}</Sheet> : null}
      {chosen ? <ItemSheet item={chosen} currency={currency} onClose={() => setChosen(null)} onAdd={(line) => { setLines([...lines, line]); setChosen(null); }} /> : null}
      {checkout ? <Checkout restaurant={restaurant} lines={current} subtotal={subtotal} onClose={() => setCheckout(false)} onPlaced={() => setLines([])} /> : null}
    </>
  );
}

function ItemSheet({ item, currency, onAdd, onClose }: { item: GuestItem; currency: string; onAdd: (line: Line) => void; onClose: () => void }): JSX.Element {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const extras = item.modifiers.filter((modifier) => picked.includes(modifier.id));
  const unitPrice = item.price + extras.reduce((sum, extra) => sum + extra.price, 0);
  return (
    <Sheet title={item.name} onClose={onClose} footer={
      <Btn tone="main" size="large" wide onClick={() => onAdd({ key: localId(), itemId: item.id, name: item.name, unitPrice, quantity, modifierIds: picked, extras: extras.map((extra) => extra.name), notes: notes.trim() })}>Add {money(unitPrice * quantity, currency)}</Btn>
    }>
      {item.description ? <p>{item.description}</p> : null}
      {item.allergens?.length ? <p><strong>Contains:</strong> {item.allergens.join(", ")}</p> : null}
      {item.modifiers.length ? (
        <div className="w-extras" role="group" aria-label="Extras">
          {item.modifiers.map((modifier) => (
            <button key={modifier.id} type="button" aria-pressed={picked.includes(modifier.id)} onClick={() => setPicked(picked.includes(modifier.id) ? picked.filter((id) => id !== modifier.id) : [...picked, modifier.id])}>
              {modifier.name}{modifier.price ? <span>+{money(modifier.price, currency)}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
      <Stepper label="Quantity" value={quantity} max={20} onChange={setQuantity} />
      <Field label="Request (optional)" hint="For allergies, please call us before you order."><Input value={notes} maxLength={300} placeholder="For example, no onion" onChange={(event) => setNotes(event.target.value)} /></Field>
    </Sheet>
  );
}

function Checkout({ restaurant, lines, subtotal, onPlaced, onClose }: { restaurant: GuestRestaurant; lines: Line[]; subtotal: number; onPlaced: () => void; onClose: () => void }): JSX.Element {
  const router = useRouter();
  const notice = useNotice();
  const { currency } = restaurant;
  const [type, setType] = useState<"TAKEAWAY" | "DELIVERY">("TAKEAWAY");
  const [payOnline, setPayOnline] = useState(restaurant.onlinePaymentsAvailable);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const surcharge = Math.round((subtotal * restaurant.surchargeRate) / 10_000);
  const delivery = type === "DELIVERY" ? restaurant.deliveryFee : 0;
  const total = subtotal + surcharge + delivery;

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    const worked = await notice.attempt(async () => {
      const placed = await send<{ trackingToken: string; checkoutUrl: string | null }>("POST", `/public/restaurants/${restaurant.slug}/orders`, {
        type, payOnline, customerName: name, customerEmail: email, customerPhone: phone,
        ...(type === "DELIVERY" ? { deliveryAddress: address.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        items: lines.map((line) => ({ menuItemId: line.itemId, quantity: line.quantity, modifierIds: line.modifierIds, ...(line.notes ? { notes: line.notes } : {}) }))
      });
      onPlaced();
      if (placed.checkoutUrl) goToPayment(placed.checkoutUrl);
      else router.push(`/order/${placed.trackingToken}`);
    });
    if (!worked) setBusy(false);
  }

  return (
    <Sheet title="Your details" onClose={onClose} footer={<Btn tone="main" size="large" wide type="submit" form="checkout" disabled={busy}>{busy ? "Placing order…" : payOnline ? `Pay ${money(total, currency)}` : `Place order, ${money(total, currency)}`}</Btn>}>
      <form id="checkout" onSubmit={(event) => void submit(event)}>
        {restaurant.deliveryEnabled ? <div className="w-field"><Choice label="Collection or delivery" value={type} options={[{ value: "TAKEAWAY", label: "Collect" }, { value: "DELIVERY", label: "Delivery" }]} onChange={setType} /></div> : null}
        <p className="w-field">{type === "DELIVERY" ? "Food is usually ready to leave" : "Usually ready to collect"} in about {restaurant.prepMinutes} minutes.</p>
        <Field label="Name"><Input required maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Phone"><Input required type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
        <Field label="Email" hint="We'll send updates about your order here."><Input required type="email" inputMode="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
        {type === "DELIVERY" ? <Field label="Delivery address"><textarea className="w-input" required rows={3} maxLength={500} autoComplete="street-address" value={address} onChange={(event) => setAddress(event.target.value)} /></Field> : null}
        <Field label="Note (optional)"><Input maxLength={500} value={notes} onChange={(event) => setNotes(event.target.value)} /></Field>
        {restaurant.onlinePaymentsAvailable ? (
          <div className="w-field"><span className="w-label">Payment</span><Choice label="Payment" value={payOnline ? "card" : "later"} options={[{ value: "card", label: "Card now" }, { value: "later", label: type === "DELIVERY" ? "On delivery" : "At the restaurant" }]} onChange={(value) => setPayOnline(value === "card")} /></div>
        ) : <p className="w-callout">Pay by cash or card when you {type === "DELIVERY" ? "receive" : "collect"} your order.</p>}
        <dl className="w-totals">
          <div><dt>Subtotal</dt><dd>{money(subtotal, currency)}</dd></div>
          {surcharge ? <div><dt>Surcharge {restaurant.surchargeRate / 100}%</dt><dd>{money(surcharge, currency)}</dd></div> : null}
          {delivery ? <div><dt>Delivery</dt><dd>{money(delivery, currency)}</dd></div> : null}
          <div className="w-total"><dt>Total</dt><dd>{money(total, currency)}</dd></div>
        </dl>
      </form>
    </Sheet>
  );
}
