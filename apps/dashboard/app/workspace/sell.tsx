"use client";

import { Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Btn, Choice, Empty, Field, Input, LoadState, MoneyPad, Sheet, Stepper, useNotice } from "../kit/kit";
import { apiFetch, send } from "../lib/api";
import { money, toMinor } from "../lib/format";
import { type Category, type MenuItem, type Modifier, type Order, ORDER_TYPE_LABEL, type OrderType, type Table, tableLabel } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { type SellTarget, useWorkspace } from "./context";
import { orderPlace } from "./order-parts";
import { PaySheet } from "./pay-sheet";

type Line = {
  key: string;
  menuItemId: string | null;
  name: string;
  unitPrice: number;
  quantity: number;
  modifiers: Modifier[];
  notes: string;
};

type Customer = { name: string; phone: string; email: string; address: string };
const NO_CUSTOMER: Customer = { name: "", phone: "", email: "", address: "" };

export function activeExtras(item: MenuItem): Modifier[] {
  return item.modifiers.map((link) => link.modifier).filter((modifier) => modifier.isActive && !modifier.deletedAt);
}

export function SellView({ target, clearTarget }: { target: SellTarget | null; clearTarget: () => void }): JSX.Element {
  const { restaurant, summary, reloadSummary, openOrder } = useWorkspace();
  const { currency } = restaurant;
  const notice = useNotice();
  const items = useLoad<MenuItem[]>(`/menu/items/${restaurant.id}`, 60_000);
  const categories = useLoad<Category[]>(`/menu/categories/${restaurant.id}`, 60_000);
  const tables = useLoad<Table[]>(`/tables?restaurantId=${restaurant.id}`, 20_000);

  const [type, setType] = useState<OrderType>("DINE_IN");
  const [tableId, setTableId] = useState("");
  const [customer, setCustomer] = useState<Customer>(NO_CUSTOMER);
  const [lines, setLines] = useState<Line[]>([]);
  const [adding, setAdding] = useState<Order | null>(null);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<{ line: Line; item: MenuItem | null; isNew: boolean } | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [paying, setPaying] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!target) return;
    clearTarget();
    if (target.tableId) {
      setAdding(null);
      setType("DINE_IN");
      setTableId(target.tableId);
    }
    if (target.orderId) {
      void apiFetch<Order>(`/orders/${target.orderId}`).then(setAdding, notice.warn);
    }
  }, [target, clearTarget, notice]);

  const active = useMemo(() => (categories.data ?? []).filter((entry) => entry.isActive), [categories.data]);
  const visible = useMemo(() => {
    const position = new Map(active.map((entry, index) => [entry.id, index]));
    const term = search.trim().toLowerCase();
    return (items.data ?? []).filter((item) =>
      item.isActive && position.has(item.categoryId) && (term ? item.name.toLowerCase().includes(term) : !category || item.categoryId === category)
    ).sort((a, b) => (position.get(a.categoryId) ?? 0) - (position.get(b.categoryId) ?? 0));
  }, [items.data, active, category, search]);

  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const rate = adding ? adding.surchargeRate : summary?.surchargeRate ?? 0;
  const surcharge = Math.round((subtotal * rate) / 10_000);
  const delivery = !adding && type === "DELIVERY" ? restaurant.deliveryFee : 0;
  const total = subtotal + surcharge + delivery;
  const table = tables.data?.find((entry) => entry.id === tableId);
  const place = adding ? orderPlace(adding) : type === "DINE_IN" ? (table ? tableLabel(table) : "No table") : customer.name || "Add customer";

  const saveLine = useCallback((line: Line): void => {
    setLines((current) => {
      if (line.quantity === 0) return current.filter((entry) => entry.key !== line.key);
      return current.some((entry) => entry.key === line.key) ? current.map((entry) => (entry.key === line.key ? line : entry)) : [...current, line];
    });
  }, []);

  function tap(item: MenuItem): void {
    const line: Line = {
      key: crypto.randomUUID(), menuItemId: item.id, name: item.name, unitPrice: toMinor(item.price, currency), quantity: 1, modifiers: [], notes: ""
    };
    if (activeExtras(item).length) {
      setEditing({ line, item, isNew: true });
      return;
    }
    const same = lines.find((entry) => entry.menuItemId === item.id && !entry.notes && !entry.modifiers.length);
    saveLine(same ? { ...same, quantity: Math.min(99, same.quantity + 1) } : line);
  }

  function clear(): void {
    setLines([]);
    setAdding(null);
    setTableId("");
    setCustomer(NO_CUSTOMER);
  }

  async function submit(pay: boolean): Promise<void> {
    if (!adding && type === "DELIVERY" && !customer.address.trim()) {
      setDetailsOpen(true);
      notice.warn(new Error("Add the delivery address first."));
      return;
    }
    const body = {
      items: lines.filter((line) => line.menuItemId).map((line) => ({
        menuItemId: line.menuItemId,
        quantity: line.quantity,
        modifierIds: line.modifiers.map((modifier) => modifier.id),
        ...(line.notes ? { notes: line.notes } : {})
      })),
      customItems: lines.filter((line) => !line.menuItemId).map(({ name, unitPrice, quantity }) => ({ name, unitPrice, quantity }))
    };
    setBusy(true);
    await notice.attempt(async () => {
      const order = adding
        ? await send<Order>("POST", `/orders/${adding.id}/items`, body)
        : await send<Order>("POST", "/orders", {
            ...body,
            restaurantId: restaurant.id,
            type,
            ...(type === "DINE_IN" && tableId ? { tableId } : {}),
            ...(customer.name ? { customerName: customer.name } : {}),
            ...(customer.phone ? { customerPhone: customer.phone } : {}),
            ...(customer.email ? { customerEmail: customer.email } : {}),
            ...(type === "DELIVERY" ? { deliveryAddress: customer.address } : {})
          });
      clear();
      notice.say(`Order #${order.number} sent to the kitchen`);
      if (pay) setPaying(order);
      await Promise.all([reloadSummary(), tables.reload()]);
    });
    setBusy(false);
  }

  if (!items.data || !categories.data) {
    return <LoadState error={items.error ?? categories.error} retry={() => { void items.reload(); void categories.reload(); }} what="the menu" />;
  }

  return (
    <div className="w-sell">
      <section className="w-sell-menu" aria-label="Menu">
        <div className="w-search">
          <Search size={22} aria-hidden="true" />
          <input aria-label="Find a dish" placeholder="Find a dish" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div className="w-cats" role="group" aria-label="Categories">
          <button type="button" aria-pressed={!category && !search} onClick={() => { setCategory(""); setSearch(""); }}>All</button>
          {active.map((entry) => (
            <button key={entry.id} type="button" aria-pressed={category === entry.id && !search} onClick={() => { setCategory(entry.id); setSearch(""); }}>{entry.name}</button>
          ))}
        </div>
        <div className="w-items">
          <button type="button" className="w-item w-item-custom" onClick={() => setCustomOpen(true)}><Plus size={24} aria-hidden="true" /><strong>Custom item</strong></button>
          {visible.map((item) => (
            <button key={item.id} type="button" className="w-item" onClick={() => tap(item)}>
              <strong>{item.name}</strong>
              <span>{money(toMinor(item.price, currency), currency)}</span>
            </button>
          ))}
        </div>
        {visible.length === 0 ? <Empty title="Nothing found">{items.data.length ? "Try another name or category." : "Add dishes under More, Menu."}</Empty> : null}
      </section>

      <section className="w-ticket" aria-label="Current order">
        {adding ? (
          <div className="w-ticket-top">
            <strong>Adding to order #{adding.number}</strong>
            <Btn onClick={clear}>Stop</Btn>
          </div>
        ) : (
          <Choice
            label="Order type"
            value={type}
            options={(["DINE_IN", "TAKEAWAY", "DELIVERY"] as const).map((value) => ({ value, label: ORDER_TYPE_LABEL[value] }))}
            onChange={setType}
          />
        )}
        <button type="button" className="w-place" disabled={adding !== null} onClick={() => setDetailsOpen(true)}>
          <strong>{place}</strong>
          {adding ? null : <span>Change</span>}
        </button>
        <div className="w-ticket-lines">
          {lines.length === 0 ? <Empty title="Tap a dish to start" /> : null}
          {lines.map((line) => (
            <div key={line.key} className="w-ticket-line">
              <button type="button" onClick={() => setEditing({ line, item: items.data?.find((item) => item.id === line.menuItemId) ?? null, isNew: false })}>
                <strong>{line.name}</strong>
                {line.modifiers.length ? <small>{line.modifiers.map((modifier) => modifier.name).join(", ")}</small> : null}
                {line.notes ? <small className="w-note">{line.notes}</small> : null}
                <span>{money(line.unitPrice * line.quantity, currency)}</span>
              </button>
              <Stepper label={line.name} min={0} value={line.quantity} onChange={(quantity) => saveLine({ ...line, quantity })} />
            </div>
          ))}
        </div>
        <dl className="w-totals">
          {surcharge ? <div><dt>Sunday/holiday surcharge {rate / 100}%</dt><dd>{money(surcharge, currency)}</dd></div> : null}
          {delivery ? <div><dt>Delivery</dt><dd>{money(delivery, currency)}</dd></div> : null}
          <div className="w-total"><dt>{adding ? "Adding" : "Total"}</dt><dd>{money(total, currency)}</dd></div>
        </dl>
        <div className="w-ticket-actions">
          <Btn size="large" aria-label="Clear order" disabled={!lines.length} onClick={() => setLines([])}><Trash2 size={24} aria-hidden="true" /></Btn>
          <Btn size="large" disabled={busy || !lines.length} onClick={() => void submit(false)}>Send</Btn>
          <Btn tone="main" size="large" disabled={busy || !lines.length} onClick={() => void submit(true)}>Send &amp; pay</Btn>
        </div>
      </section>

      {editing ? <LineSheet {...editing} currency={currency} onSave={(line) => { saveLine(line); setEditing(null); }} onClose={() => setEditing(null)} /> : null}
      {customOpen ? <CustomSheet currency={currency} onAdd={(name, unitPrice) => {
        saveLine({ key: crypto.randomUUID(), menuItemId: null, name, unitPrice, quantity: 1, modifiers: [], notes: "" });
        setCustomOpen(false);
      }} onClose={() => setCustomOpen(false)} /> : null}
      {detailsOpen ? (
        <Sheet wide title={type === "DINE_IN" ? "Choose a table" : "Customer"} onClose={() => setDetailsOpen(false)} footer={<Btn tone="main" size="large" wide onClick={() => setDetailsOpen(false)}>Done</Btn>}>
          {type === "DINE_IN" ? (
            <div className="w-tablepick">
              <button type="button" aria-pressed={!tableId} onClick={() => { setTableId(""); setDetailsOpen(false); }}><strong>None</strong><small>Counter</small></button>
              {[...(tables.data ?? [])].sort((a, b) => a.tableNumber.localeCompare(b.tableNumber, undefined, { numeric: true })).map((entry) => (
                <button key={entry.id} type="button" aria-pressed={tableId === entry.id} onClick={() => { setTableId(entry.id); setDetailsOpen(false); }}>
                  <strong>{entry.tableNumber}</strong>
                  <small>{entry.status === "OCCUPIED" ? "In use" : `${entry.capacity} seats`}</small>
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="w-cols">
                <Field label="Name"><Input value={customer.name} maxLength={100} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} /></Field>
                <Field label="Phone"><Input type="tel" inputMode="tel" value={customer.phone} maxLength={40} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} /></Field>
              </div>
              <Field label="Email" hint="They'll get updates and a receipt."><Input type="email" inputMode="email" value={customer.email} onChange={(event) => setCustomer({ ...customer, email: event.target.value })} /></Field>
              {type === "DELIVERY" ? <Field label="Delivery address"><textarea className="w-input" rows={3} maxLength={500} value={customer.address} onChange={(event) => setCustomer({ ...customer, address: event.target.value })} /></Field> : null}
            </>
          )}
        </Sheet>
      ) : null}
      {paying ? <PaySheet order={paying} onChange={setPaying} onClose={() => {
        const unfinished = paying.amountPaid < paying.total;
        setPaying(null);
        if (unfinished) openOrder(paying.id);
      }} /> : null}
    </div>
  );
}

function LineSheet({ line, item, isNew, currency, onSave, onClose }: {
  line: Line; item: MenuItem | null; isNew: boolean; currency: string; onSave: (line: Line) => void; onClose: () => void;
}): JSX.Element {
  const [draft, setDraft] = useState(line);
  const base = item ? toMinor(item.price, currency) : line.unitPrice;
  const extras = item ? activeExtras(item) : [];
  function toggle(modifier: Modifier): void {
    const modifiers = draft.modifiers.some((entry) => entry.id === modifier.id)
      ? draft.modifiers.filter((entry) => entry.id !== modifier.id)
      : [...draft.modifiers, modifier];
    setDraft({ ...draft, modifiers, unitPrice: base + modifiers.reduce((sum, entry) => sum + toMinor(entry.price, currency), 0) });
  }
  return (
    <Sheet title={line.name} onClose={onClose} footer={
      <>
        {isNew ? null : <Btn tone="danger" size="large" onClick={() => onSave({ ...draft, quantity: 0 })}>Remove</Btn>}
        <Btn tone="main" size="large" onClick={() => onSave(draft)}>{isNew ? "Add" : "Save"} · {money(draft.unitPrice * draft.quantity, currency)}</Btn>
      </>
    }>
      {extras.length ? (
        <div className="w-extras" role="group" aria-label="Extras">
          {extras.map((modifier) => (
            <button key={modifier.id} type="button" aria-pressed={draft.modifiers.some((entry) => entry.id === modifier.id)} onClick={() => toggle(modifier)}>
              {modifier.name}{modifier.price ? <span>+{money(toMinor(modifier.price, currency), currency)}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
      <Stepper label="Quantity" value={draft.quantity} onChange={(quantity) => setDraft({ ...draft, quantity })} />
      {item ? <Field label="Note for the kitchen"><Input value={draft.notes} maxLength={300} placeholder="For example, no onion" onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></Field> : null}
    </Sheet>
  );
}

function CustomSheet({ currency, onAdd, onClose }: { currency: string; onAdd: (name: string, price: number) => void; onClose: () => void }): JSX.Element {
  const [name, setName] = useState("");
  const [price, setPrice] = useState(0);
  return (
    <Sheet title="Custom item" onClose={onClose} footer={<Btn tone="main" size="large" wide disabled={!price} onClick={() => onAdd(name.trim() || "Custom item", price)}>Add {money(price, currency)}</Btn>}>
      <Field label="Name (optional)"><Input value={name} maxLength={100} onChange={(event) => setName(event.target.value)} /></Field>
      <MoneyPad label="Price" value={price} currency={currency} onChange={setPrice} />
    </Sheet>
  );
}
