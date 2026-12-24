"use client";

import { Plus } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, useRef, useState } from "react";
import { Btn, Choice, Empty, Field, Input, LoadState, Sheet, Stepper, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { addDays, duration, localParts, minutesSince, money, zonedToUtc } from "../lib/format";
import { type Booking, type Floor, type Order, type Table, tableLabel, type TableStatus } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { type BookingDraft, BookingSheet, SeatSheet } from "./booking-sheets";
import { useWorkspace } from "./context";
import { useNow } from "./home";
import { ViewHead } from "./view-head";

const STATUS: Record<TableStatus, { label: string; look: string }> = {
  AVAILABLE: { label: "Free", look: "free" },
  RESERVED: { label: "Reserved", look: "soon" },
  OCCUPIED: { label: "In use", look: "used" },
  WAITING: { label: "In use", look: "used" },
  BILL_REQUESTED: { label: "Wants the bill", look: "bill" },
  CLEANING: { label: "Cleaning", look: "clean" },
  OUT_OF_SERVICE: { label: "Not in use", look: "off" }
};
const SOON_MINUTES = 60;
const GRID = 10;

type TableDraft = { id: string | null; tableNumber: string; name: string; capacity: number; shape: string; size: number };
type Position = { x: number; y: number };

export function TablesView(): JSX.Element {
  const { restaurant, isManager } = useWorkspace();
  const { id, timezone, currency } = restaurant;
  const notice = useNotice();
  const now = useNow();
  const today = localParts(new Date(now), timezone).date;
  const tables = useLoad<Table[]>(`/tables?restaurantId=${id}`, 10_000);
  const floors = useLoad<Floor[]>(`/floors?restaurantId=${id}`);
  const orders = useLoad<Order[]>(`/orders?restaurantId=${id}`, 10_000);
  const bookings = useLoad<Booking[]>(
    `/reservations?restaurantId=${id}&from=${zonedToUtc(today, "00:00", timezone).toISOString()}&to=${zonedToUtc(addDays(today, 1), "04:00", timezone).toISOString()}`,
    15_000
  );
  const [floorId, setFloorId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<TableDraft | null>(null);
  const [seatAt, setSeatAt] = useState<string | null>(null);
  const [booking, setBooking] = useState<BookingDraft | null>(null);
  const [floorName, setFloorName] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; pointer: number; scale: number; from: Position; origin: Position; at: Position; moved: boolean } | null>(null);

  // The browser sends a click after a drag ends; this tells it apart from a tap.
  const dragged = useRef(false);

  const refresh = (): void => {
    void tables.reload();
    void bookings.reload();
    void orders.reload();
  };
  if (!tables.data || !floors.data) return <LoadState error={tables.error ?? floors.error} retry={() => { refresh(); void floors.reload(); }} what="your tables" />;

  const sortedFloors = [...floors.data].sort((a, b) => b.width * b.height - a.width * a.height);
  const floor = sortedFloors.find((entry) => entry.id === floorId) ?? sortedFloors[0];
  const onFloor = tables.data.filter((table) => floor && table.floorPlanId === floor.id);
  const loose = tables.data.filter((table) => !sortedFloors.some((entry) => entry.id === table.floorPlanId));
  const table = tables.data.find((entry) => entry.id === selected);
  const seatedAt = (tableId: string): Booking | undefined => bookings.data?.find((entry) => entry.tableId === tableId && entry.status === "SEATED");
  const nextAt = (tableId: string): Booking | undefined => bookings.data?.find((entry) =>
    entry.tableId === tableId && (entry.status === "PENDING" || entry.status === "CONFIRMED") && Date.parse(entry.reservationDate) + entry.durationMinutes * 60_000 > now
  );
  const ordersAt = (tableId: string): Order[] => orders.data?.filter((order) => order.tableId === tableId) ?? [];

  const down = (event: ReactPointerEvent<HTMLButtonElement>, entry: Table): void => {
    dragged.current = false;
    if (!editing || !floor) return;
    const canvas = event.currentTarget.parentElement;
    if (!canvas) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const origin = { x: entry.x, y: entry.y };
    setDrag({ id: entry.id, pointer: event.pointerId, scale: floor.width / canvas.clientWidth, from: { x: event.clientX, y: event.clientY }, origin, at: origin, moved: false });
  };
  const move = (event: ReactPointerEvent, entry: Table): void => {
    if (!drag || !floor || drag.pointer !== event.pointerId) return;
    const place = (start: number, delta: number, limit: number): number => Math.min(limit, Math.max(0, Math.round((start + delta * drag.scale) / GRID) * GRID));
    const at = {
      x: place(drag.origin.x, event.clientX - drag.from.x, floor.width - entry.width),
      y: place(drag.origin.y, event.clientY - drag.from.y, floor.height - entry.height)
    };
    setDrag({ ...drag, at, moved: drag.moved || at.x !== drag.origin.x || at.y !== drag.origin.y });
  };
  const drop = (): void => {
    if (!drag) return;
    const { id: tableId, at, moved } = drag;
    setDrag(null);
    if (!moved) return;
    dragged.current = true;
    tables.setData((tables.data ?? []).map((entry) => (entry.id === tableId ? { ...entry, ...at } : entry)));
    void notice.attempt(() => send("PUT", `/tables/${tableId}`, at)).then(() => tables.reload());
  };
  const edit = (entry: Table): void => setDraft({ id: entry.id, tableNumber: entry.tableNumber, name: entry.name ?? "", capacity: entry.capacity, shape: entry.shape, size: entry.width });

  async function saveTable(value: TableDraft): Promise<void> {
    const details = { tableNumber: value.tableNumber.trim(), name: value.name.trim(), capacity: value.capacity, shape: value.shape, width: value.shape === "LONG" ? value.size * 2 : value.size, height: value.size };
    const worked = await notice.attempt(() => value.id
      ? send("PUT", `/tables/${value.id}`, { ...details, ...(floor && loose.some((entry) => entry.id === value.id) ? { floorPlanId: floor.id } : {}) })
      : send("POST", "/tables", { ...details, restaurantId: id, ...(floor ? { floorPlanId: floor.id } : {}), x: GRID * 2, y: GRID * 2 }), "Table saved");
    if (worked) {
      setDraft(null);
      refresh();
    }
  }

  return (
    <>
      <ViewHead title="Tables" note={editing ? "Drag tables to match your room. Tap one to change it." : `${tables.data.filter((entry) => entry.status === "AVAILABLE").length} free of ${tables.data.length}`}>
        {editing ? <Btn onClick={() => setFloorName("")}>New room</Btn> : <Btn onClick={() => setSeatAt("")}>Seat walk-in</Btn>}
        {editing && floor ? <Btn onClick={() => setDraft({ id: null, tableNumber: String(Math.max(0, ...tables.data!.map((entry) => Number(entry.tableNumber) || 0)) + 1), name: "", capacity: 4, shape: "RECTANGLE", size: 80 })}><Plus size={20} aria-hidden="true" /> Add table</Btn> : null}
        {isManager ? <Btn tone={editing ? "main" : "plain"} onClick={() => setEditing(!editing)}>{editing ? "Done" : "Edit layout"}</Btn> : null}
      </ViewHead>
      {sortedFloors.length > 1 && floor ? <Choice label="Room" value={floor.id} options={sortedFloors.map((entry) => ({ value: entry.id, label: entry.name }))} onChange={setFloorId} /> : null}
      {!floor ? <Empty title="No rooms yet">{isManager ? <Btn tone="main" onClick={() => { setEditing(true); setFloorName(""); }}>Add your first room</Btn> : "Ask a manager to set up the layout."}</Empty> : (
        <div className="w-floor-wrap">
          <div className={`w-floor ${editing ? "w-floor-edit" : ""}`} style={{ aspectRatio: `${floor.width} / ${floor.height}` }}>
            {onFloor.map((entry) => {
              const seated = seatedAt(entry.id);
              const next = nextAt(entry.id);
              const soon = next && Date.parse(next.reservationDate) - now < SOON_MINUTES * 60_000;
              const total = ordersAt(entry.id).reduce((sum, order) => sum + order.total, 0);
              const look = entry.status === "AVAILABLE" && soon ? "soon" : STATUS[entry.status].look;
              const at = drag?.id === entry.id ? drag.at : entry;
              return (
                <button
                  key={entry.id}
                  type="button"
                  className={`w-table w-table-${look} ${["ROUND", "CIRCLE"].includes(entry.shape) ? "w-table-round" : ""}`}
                  style={{ left: `${(at.x / floor.width) * 100}%`, top: `${(at.y / floor.height) * 100}%`, width: `${(entry.width / floor.width) * 100}%`, height: `${(entry.height / floor.height) * 100}%` }}
                  onPointerDown={(event) => down(event, entry)}
                  onPointerMove={(event) => move(event, entry)}
                  onPointerUp={drop}
                  onPointerCancel={() => setDrag(null)}
                  onClick={() => { if (!editing) setSelected(entry.id); else if (!dragged.current) edit(entry); }}
                >
                  <strong>{entry.tableNumber}</strong>
                  <small>
                    {editing ? `${entry.capacity} seats`
                      : seated ? duration(minutesSince(seated.seatedAt ?? seated.reservationDate, now))
                      : total ? money(total, currency)
                      : look === "soon" && next ? localParts(new Date(next.reservationDate), timezone).time
                      : look === "free" ? `${entry.capacity} seats` : STATUS[entry.status].label}
                  </small>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <ul className="w-legend">
        <li className="w-table-free">Free</li><li className="w-table-soon">Booked soon</li><li className="w-table-used">In use</li><li className="w-table-clean">Cleaning</li><li className="w-table-off">Not in use</li>
      </ul>
      {loose.length ? <div className="w-row w-wrap"><strong>Not in a room:</strong>{loose.map((entry) => <Btn key={entry.id} onClick={() => (editing ? edit(entry) : setSelected(entry.id))}>{tableLabel(entry)}</Btn>)}</div> : null}

      {table ? (
        <TableSheet
          table={table}
          seated={seatedAt(table.id)}
          next={nextAt(table.id)}
          orders={ordersAt(table.id)}
          onSeat={() => { setSelected(null); setSeatAt(table.id); }}
          onBooking={(entry) => { setSelected(null); setBooking(entry ? { booking: entry, date: today } : { date: today, tableId: table.id }); }}
          onChanged={refresh}
          onClose={() => setSelected(null)}
        />
      ) : null}
      {draft ? <TableEditor draft={draft} onSave={saveTable} onDelete={async () => {
        if (await notice.attempt(() => send("DELETE", `/tables/${draft.id}`), "Table removed")) { setDraft(null); refresh(); }
      }} onClose={() => setDraft(null)} /> : null}
      {seatAt !== null ? <SeatSheet tables={tables.data} tableId={seatAt} onSeated={refresh} onClose={() => setSeatAt(null)} /> : null}
      {booking ? <BookingSheet draft={booking} tables={tables.data} onSaved={refresh} onClose={() => setBooking(null)} /> : null}
      {floorName !== null ? (
        <Sheet title="New room" onClose={() => setFloorName(null)} footer={<Btn tone="main" size="large" wide disabled={!floorName.trim()} onClick={() => {
          void notice.attempt(async () => {
            const created = await send<Floor>("POST", "/floors", { restaurantId: id, name: floorName.trim(), width: 1200, height: 700 });
            await floors.reload();
            setFloorId(created.id);
            setFloorName(null);
          }, "Room added");
        }}>Add room</Btn>}>
          <Field label="Name"><Input value={floorName} maxLength={60} placeholder="Main dining room" onChange={(event) => setFloorName(event.target.value)} /></Field>
        </Sheet>
      ) : null}
    </>
  );
}

function TableSheet({ table, seated, next, orders, onSeat, onBooking, onChanged, onClose }: {
  table: Table;
  seated: Booking | undefined;
  next: Booking | undefined;
  orders: Order[];
  onSeat: () => void;
  onBooking: (booking?: Booking) => void;
  onChanged: () => void;
  onClose: () => void;
}): JSX.Element {
  const { restaurant, sell, openOrder } = useWorkspace();
  const notice = useNotice();
  const run = (action: () => Promise<unknown>, done: string): void => void notice.attempt(action, done).then((worked) => {
    onChanged();
    if (worked) onClose();
  });
  const setStatus = (status: TableStatus): void => run(() => send("PUT", `/tables/${table.id}/status`, { status }), `${tableLabel(table)}: ${STATUS[status].label.toLowerCase()}`);
  return (
    <Sheet title={`${tableLabel(table)}${table.name ? `, ${table.name}` : ""}`} onClose={onClose}>
      <p>{seated ? `${seated.customerName}, ${seated.partySize} guests` : STATUS[table.status].label} · {table.capacity} seats</p>
      <div className="w-big-buttons">
        {orders.map((order) => (
          <Btn key={order.id} tone="main" size="large" onClick={() => { onClose(); openOrder(order.id); }}>Order #{order.number}: {money(order.total - order.amountPaid, order.currency)} to pay</Btn>
        ))}
        {!seated && table.status === "AVAILABLE" ? <Btn tone="main" size="large" onClick={onSeat}>Seat walk-in</Btn> : null}
        {next && !seated ? <Btn size="large" onClick={() => onBooking(next)}>{localParts(new Date(next.reservationDate), restaurant.timezone).time} booking: {next.customerName}</Btn> : null}
        <Btn size="large" onClick={() => { onClose(); sell({ tableId: table.id }); }}>{orders.length ? "New separate order" : "Take order"}</Btn>
        {seated ? <Btn size="large" onClick={() => run(() => send("PATCH", `/reservations/${seated.id}`, { status: "COMPLETED" }), `${tableLabel(table)}: guests left`)}>Guests left</Btn> : null}
        <Btn size="large" onClick={() => onBooking()}>Book for later</Btn>
      </div>
      <h3 className="w-label">Set table to</h3>
      <div className="w-choice">
        {(["AVAILABLE", "OCCUPIED", "CLEANING", "OUT_OF_SERVICE"] as const).map((status) => (
          <button key={status} type="button" aria-pressed={table.status === status} disabled={status === "AVAILABLE" && (seated !== undefined || orders.length > 0)} onClick={() => setStatus(status)}>{STATUS[status].label}</button>
        ))}
      </div>
    </Sheet>
  );
}

function TableEditor({ draft, onSave, onDelete, onClose }: { draft: TableDraft; onSave: (draft: TableDraft) => Promise<void>; onDelete: () => Promise<void>; onClose: () => void }): JSX.Element {
  const [value, setValue] = useState(draft);
  const [confirming, setConfirming] = useState(false);
  return (
    <Sheet title={draft.id ? `Table ${draft.tableNumber}` : "New table"} onClose={onClose} footer={
      <>
        {draft.id ? <Btn tone="danger" size="large" onClick={() => (confirming ? void onDelete() : setConfirming(true))}>{confirming ? "Tap again to remove" : "Remove"}</Btn> : null}
        <Btn tone="main" size="large" disabled={!value.tableNumber.trim()} onClick={() => void onSave(value)}>Save table</Btn>
      </>
    }>
      <div className="w-cols">
        <Field label="Number"><Input value={value.tableNumber} maxLength={10} onChange={(event) => setValue({ ...value, tableNumber: event.target.value })} /></Field>
        <Field label="Name (optional)"><Input value={value.name} maxLength={40} placeholder="Window" onChange={(event) => setValue({ ...value, name: event.target.value })} /></Field>
      </div>
      <div className="w-field"><span className="w-label">Seats</span><Stepper label="Seats" value={value.capacity} onChange={(capacity) => setValue({ ...value, capacity })} /></div>
      <div className="w-field"><span className="w-label">Shape</span><Choice label="Shape" value={value.shape} options={[{ value: "RECTANGLE", label: "Square" }, { value: "ROUND", label: "Round" }, { value: "LONG", label: "Long" }]} onChange={(shape) => setValue({ ...value, shape })} /></div>
      <div className="w-field"><span className="w-label">Size</span><Choice label="Size" value={value.size} options={[{ value: 80, label: "Small" }, { value: 110, label: "Medium" }, { value: 140, label: "Large" }]} onChange={(size) => setValue({ ...value, size })} /></div>
    </Sheet>
  );
}
