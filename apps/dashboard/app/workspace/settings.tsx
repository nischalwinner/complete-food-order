"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Btn, Field, Input, MoneyInput, Pill, Sheet, Toggle, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { money } from "../lib/format";
import type { DayHours, Restaurant } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";
import { WidgetSetup } from "./widget-setup";
import { ViewHead } from "./view-head";

export type Branch = { id: string; restaurantId: string; name: string; code: string; city: string | null; country: string | null };

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEK_FROM_MONDAY = [1, 2, 3, 4, 5, 6, 0];
const DEFAULT_DAY: DayHours = { closed: false, open: "11:00", close: "22:00" };

function timezones(): string[] {
  return typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
}

function Zones({ value, onChange }: { value: string; onChange: (value: string) => void }): JSX.Element {
  return (
    <select className="w-input" value={value} onChange={(event) => onChange(event.target.value)}>
      {Array.from(new Set([value, ...timezones()])).map((zone) => <option key={zone} value={zone}>{zone.replace(/_/g, " ")}</option>)}
    </select>
  );
}

export function AddRestaurant({ onAdded }: { onAdded: () => void }): JSX.Element {
  const notice = useNotice();
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("AUD");
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const slug = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return (
    <form onSubmit={(event: FormEvent) => {
      event.preventDefault();
      void notice.attempt(() => send("POST", "/restaurants", { name: name.trim(), slug, currency: currency.toUpperCase(), timezone }), "Restaurant added").then((worked) => { if (worked) onAdded(); });
    }}>
      <Field label="Name"><Input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></Field>
      <div className="w-cols">
        <Field label="Currency"><Input required pattern="[A-Za-z]{3}" maxLength={3} value={currency} onChange={(event) => setCurrency(event.target.value)} /></Field>
        <Field label="Time zone"><Zones value={timezone} onChange={setTimezone} /></Field>
      </div>
      <Btn tone="main" size="large" type="submit" wide disabled={!slug}>Add restaurant</Btn>
    </form>
  );
}

export function SettingsView(): JSX.Element {
  const { restaurant, reloadRestaurants, reloadSummary, summary } = useWorkspace();
  const notice = useNotice();
  const [form, setForm] = useState(restaurant);
  const [busy, setBusy] = useState(false);
  const justSaved = useRef(false);
  const [holiday, setHoliday] = useState("");
  const [adding, setAdding] = useState(false);
  const set = <K extends keyof Restaurant>(key: K, value: Restaurant[K]): void => setForm((current) => ({ ...current, [key]: value }));
  const dirty = JSON.stringify(form) !== JSON.stringify(restaurant);
  const hours = form.openingHours;
  const dates = form.surchargeDates ?? [];
  const setDay = (day: number, change: Partial<DayHours>): void => set("openingHours", (hours ?? DAYS.map(() => DEFAULT_DAY)).map((entry, index) => (index === day ? { ...entry, ...change } : entry)));

  // The server tidies some values, so show what it stored. Other reloads must not undo unsaved changes.
  useEffect(() => {
    if (!justSaved.current) return;
    justSaved.current = false;
    setForm(restaurant);
  }, [restaurant]);

  async function save(): Promise<void> {
    setBusy(true);
    await notice.attempt(async () => {
      await send("PUT", `/restaurants/${restaurant.id}`, {
        name: form.name.trim(), phone: form.phone ?? "", email: form.email ?? "", address: form.address ?? "",
        timezone: form.timezone, currency: form.currency.toUpperCase(),
        onlineOrderingEnabled: form.onlineOrderingEnabled, onlineBookingEnabled: form.onlineBookingEnabled, autoConfirmBookings: form.autoConfirmBookings,
        deliveryEnabled: form.deliveryEnabled, deliveryFee: form.deliveryFee, minimumOrder: form.minimumOrder, prepMinutes: form.prepMinutes, maxPartySize: form.maxPartySize,
        cardGuaranteeOver: form.cardGuaranteeOver, noShowFee: form.noShowFee, cancelNoticeHours: form.cancelNoticeHours,
        surchargeRate: form.surchargeRate, surchargeSundays: form.surchargeSundays, surchargeDates: dates,
        ...(hours ? { openingHours: hours } : {})
      });
      justSaved.current = true;
      await Promise.all([reloadRestaurants(), reloadSummary()]);
    }, "Settings saved");
    setBusy(false);
  }

  return (
    <>
      <ViewHead title="Settings">
        {dirty ? <Btn onClick={() => setForm(restaurant)}>Undo changes</Btn> : null}
        <Btn tone="main" disabled={!dirty || busy} onClick={() => void save()}>{dirty ? "Save changes" : "Saved"}</Btn>
      </ViewHead>
      <div className="w-settings">
        <section className="w-panel">
          <h2>Your restaurant</h2>
          <Field label="Name"><Input value={form.name} maxLength={100} onChange={(event) => set("name", event.target.value)} /></Field>
          <div className="w-cols">
            <Field label="Phone"><Input type="tel" maxLength={40} value={form.phone ?? ""} onChange={(event) => set("phone", event.target.value)} /></Field>
            <Field label="Email" hint="New online orders and bookings are sent here."><Input type="email" value={form.email ?? ""} onChange={(event) => set("email", event.target.value)} /></Field>
          </div>
          <Field label="Address"><Input maxLength={180} value={form.address ?? ""} onChange={(event) => set("address", event.target.value)} /></Field>
          <div className="w-cols">
            <Field label="Currency"><Input maxLength={3} value={form.currency} onChange={(event) => set("currency", event.target.value)} /></Field>
            <Field label="Time zone"><Zones value={form.timezone} onChange={(value) => set("timezone", value)} /></Field>
          </div>
        </section>

        <section className="w-panel">
          <h2>Opening hours</h2>
          {hours ? null : <p className="w-callout w-callout-warn">No hours set, so online ordering and booking are open all day. Set your hours below.</p>}
          <div className="w-hours">
            {WEEK_FROM_MONDAY.map((day) => {
              const entry = hours?.[day] ?? DEFAULT_DAY;
              const label = DAYS[day] ?? "";
              return (
                <div key={day}>
                  <Toggle label={label} checked={hours !== null && !entry.closed} onChange={(open) => setDay(day, { closed: !open })} />
                  {hours && !entry.closed ? (
                    <><Input type="time" aria-label={`${label} opens`} value={entry.open} onChange={(event) => event.target.value && setDay(day, { open: event.target.value })} /><span>to</span><Input type="time" aria-label={`${label} closes`} value={entry.close} onChange={(event) => event.target.value && setDay(day, { close: event.target.value })} /></>
                  ) : <span className="w-hint">{hours ? "Closed" : "Not set"}</span>}
                </div>
              );
            })}
          </div>
          {hours ? null : <Btn onClick={() => set("openingHours", DAYS.map(() => DEFAULT_DAY))}>Start with 11:00 to 22:00 every day</Btn>}
        </section>

        <section className="w-panel">
          <h2>Online ordering</h2>
          <Toggle label="Take orders online" checked={form.onlineOrderingEnabled} onChange={(value) => set("onlineOrderingEnabled", value)} />
          <PublicLink path={`/r/${restaurant.slug}`} live={restaurant.onlineOrderingEnabled} />
          <div className="w-cols">
            <Field label="Usual wait (minutes)"><Input type="number" min={5} max={240} value={form.prepMinutes} onChange={(event) => set("prepMinutes", Number(event.target.value))} /></Field>
            <Field label="Minimum order"><MoneyInput value={form.minimumOrder} currency={restaurant.currency} onChange={(value) => set("minimumOrder", value)} /></Field>
          </div>
          <Toggle label="Offer delivery" checked={form.deliveryEnabled} onChange={(value) => set("deliveryEnabled", value)} />
          {form.deliveryEnabled ? <Field label="Delivery fee"><MoneyInput value={form.deliveryFee} currency={restaurant.currency} onChange={(value) => set("deliveryFee", value)} /></Field> : null}
          <p>Card payment online: {summary?.onlinePaymentsAvailable ? <Pill tone="green">On</Pill> : <><Pill tone="amber">Not set up</Pill> Guests pay when they collect. Add Stripe keys on the server to turn it on.</>}</p>
        </section>

        <section className="w-panel">
          <h2>Online booking</h2>
          <Toggle label="Take bookings online" checked={form.onlineBookingEnabled} onChange={(value) => set("onlineBookingEnabled", value)} />
          <PublicLink path={`/r/${restaurant.slug}/book`} live={restaurant.onlineBookingEnabled} />
          <Toggle label="Confirm bookings automatically" hint="When off, you confirm each one yourself." checked={form.autoConfirmBookings} onChange={(value) => set("autoConfirmBookings", value)} />
          <Field label="Largest group online"><Input type="number" min={1} max={100} value={form.maxPartySize} onChange={(event) => set("maxPartySize", Number(event.target.value))} /></Field>
          <Toggle label="Ask bigger groups for a card" hint="Nothing is charged when they book. You decide each time whether to charge a missed booking." checked={form.cardGuaranteeOver !== null} onChange={(value) => set("cardGuaranteeOver", value ? restaurant.cardGuaranteeOver ?? 6 : null)} />
          {form.cardGuaranteeOver === null ? null : (
            <>
              <div className="w-cols">
                <Field label="Groups of more than"><Input type="number" min={0} max={100} value={form.cardGuaranteeOver} onChange={(event) => set("cardGuaranteeOver", Number(event.target.value))} /></Field>
                <Field label="Charge per person"><MoneyInput value={form.noShowFee} currency={restaurant.currency} onChange={(value) => set("noShowFee", value)} /></Field>
                <Field label="Free to cancel until (hours before)"><Input type="number" min={1} max={168} value={form.cancelNoticeHours} onChange={(event) => set("cancelNoticeHours", Number(event.target.value))} /></Field>
              </div>
              <p>Guests see: {money(form.noShowFee, restaurant.currency)} per person if they don&apos;t show up or cancel less than {form.cancelNoticeHours} hours before.</p>
              {form.cardGuaranteeOver >= form.maxPartySize ? <p className="w-callout w-callout-warn">Nobody will be asked, because your largest group online is {form.maxPartySize}.</p> : null}
              {summary && !summary.onlinePaymentsAvailable ? <p className="w-callout w-callout-warn">This isn&apos;t working yet. Add Stripe keys on the server to turn it on. Until then, big groups can book without a card.</p> : null}
            </>
          )}
        </section>

        <section className="w-panel">
          <h2>Sunday and holiday surcharge</h2>
          <p>Added to every order on these days, however the guest pays. Your menu must clearly show the percentage and the days.</p>
          <Field label="Surcharge (%)"><Input type="number" min={0} max={50} step={0.5} value={form.surchargeRate / 100} onChange={(event) => set("surchargeRate", Math.round(Number(event.target.value) * 100))} /></Field>
          <Toggle label="Every Sunday" checked={form.surchargeSundays} onChange={(value) => set("surchargeSundays", value)} />
          <div className="w-field">
            <span className="w-label">Public holidays</span>
            <div className="w-row w-wrap">
              {dates.map((date) => <Btn key={date} aria-label={`Remove ${date}`} onClick={() => set("surchargeDates", dates.filter((entry) => entry !== date))}>{new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })} ×</Btn>)}
            </div>
            <div className="w-row">
              <Input type="date" aria-label="Holiday date" value={holiday} onChange={(event) => setHoliday(event.target.value)} />
              <Btn disabled={!holiday || dates.includes(holiday)} onClick={() => { set("surchargeDates", [...dates, holiday].sort()); setHoliday(""); }}>Add</Btn>
            </div>
          </div>
        </section>

        <WidgetSetup />
        <Branches />
        <section className="w-panel"><h2>Another restaurant</h2><p>Each restaurant has its own menu, tables, staff and reports.</p><Btn onClick={() => setAdding(true)}>Add restaurant</Btn></section>
      </div>
      {adding ? <Sheet title="Add restaurant" onClose={() => setAdding(false)}><AddRestaurant onAdded={() => { setAdding(false); void reloadRestaurants(); }} /></Sheet> : null}
    </>
  );
}

function PublicLink({ path, live }: { path: string; live: boolean }): JSX.Element | null {
  const notice = useNotice();
  if (!live) return null;
  return (
    <div className="w-row w-wrap">
      <a className="w-btn w-btn-plain" href={path} target="_blank" rel="noreferrer">Open page</a>
      <Btn onClick={() => void notice.attempt(() => navigator.clipboard.writeText(`${window.location.origin}${path}`), "Link copied")}>Copy link</Btn>
    </div>
  );
}

function Branches(): JSX.Element {
  const { restaurant } = useWorkspace();
  const notice = useNotice();
  const branches = useLoad<Branch[]>("/branches");
  const [editing, setEditing] = useState<Branch | "new" | null>(null);
  const own = branches.data?.filter((branch) => branch.restaurantId === restaurant.id) ?? [];
  return (
    <section className="w-panel">
      <h2>Branches</h2>
      {branches.error ? <p role="alert">{branches.error}</p> : null}
      <ul className="w-list">{own.map((branch) => <li key={branch.id}><button type="button" className="w-list-btn" onClick={() => setEditing(branch)}><div><strong>{branch.name}</strong><small>{[branch.city, branch.country].filter(Boolean).join(", ")}</small></div></button></li>)}</ul>
      <Btn onClick={() => setEditing("new")}>Add branch</Btn>
      {editing ? <BranchSheet branch={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSave={(value) => {
        const code = value.name.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "BRANCH";
        void notice.attempt(() => (editing === "new" ? send("POST", `/branches/${restaurant.id}`, { ...value, code }) : send("PUT", `/branches/${editing.id}`, value)), "Branch saved").then((worked) => {
          if (worked) { setEditing(null); void branches.reload(); }
        });
      }} /> : null}
    </section>
  );
}

function BranchSheet({ branch, onSave, onClose }: { branch: Branch | null; onSave: (value: { name: string; city: string; country: string }) => void; onClose: () => void }): JSX.Element {
  const [name, setName] = useState(branch?.name ?? "");
  const [city, setCity] = useState(branch?.city ?? "");
  const [country, setCountry] = useState(branch?.country ?? "");
  return (
    <Sheet title={branch ? branch.name : "New branch"} onClose={onClose} footer={<Btn tone="main" size="large" wide disabled={!name.trim()} onClick={() => onSave({ name: name.trim(), city: city.trim(), country: country.trim() })}>Save branch</Btn>}>
      <Field label="Name"><Input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} /></Field>
      <div className="w-cols">
        <Field label="City"><Input value={city} maxLength={80} onChange={(event) => setCity(event.target.value)} /></Field>
        <Field label="Country"><Input value={country} maxLength={80} onChange={(event) => setCountry(event.target.value)} /></Field>
      </div>
    </Sheet>
  );
}
