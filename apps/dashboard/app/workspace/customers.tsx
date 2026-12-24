"use client";

import { Mail, Phone } from "lucide-react";
import { useState } from "react";
import { Btn, Empty, Input, LoadState } from "../kit/kit";
import { money } from "../lib/format";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";
import { ViewHead } from "./view-head";

type Contact = { name: string; email: string | null; phone: string | null; orders: number; bookings: number; spent: number; lastSeen: string };
const EMAIL_LIMIT = 25;

export function CustomersView(): JSX.Element {
  const { restaurant, emailTo } = useWorkspace();
  const contacts = useLoad<Contact[]>(`/orders/customers?restaurantId=${restaurant.id}`);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const term = search.trim().toLowerCase();
  const shown = (contacts.data ?? []).filter((contact) => !term || [contact.name, contact.email, contact.phone].some((value) => value?.toLowerCase().includes(term)));
  return (
    <>
      <ViewHead title="Customers" note="People who left an email or phone number with an order or booking.">
        {picked.length ? <Btn onClick={() => setPicked([])}>Clear</Btn> : null}
        <Btn tone="main" disabled={!picked.length} onClick={() => emailTo(picked)}><Mail size={20} aria-hidden="true" /> Email {picked.length || ""}</Btn>
      </ViewHead>
      <Input aria-label="Find a customer" placeholder="Find by name, email or phone" value={search} onChange={(event) => setSearch(event.target.value)} />
      {!contacts.data ? <LoadState error={contacts.error} retry={() => void contacts.reload()} what="your customers" /> : null}
      {contacts.data && !shown.length ? <Empty title={term ? "Nobody found" : "No customers yet"}>{term ? null : "They'll appear after their first order or booking."}</Empty> : null}
      <ul className="w-list">
        {shown.map((contact) => {
          const { email } = contact;
          return (
            <li key={email ?? contact.phone}>
              {email ? (
                <label className="w-check"><input type="checkbox" aria-label={`Select ${contact.name}`} checked={picked.includes(email)} disabled={!picked.includes(email) && picked.length >= EMAIL_LIMIT}
                  onChange={(event) => setPicked(event.target.checked ? [...picked, email] : picked.filter((entry) => entry !== email))} /></label>
              ) : <span className="w-check" />}
              <div>
                <strong>{contact.name}</strong>
                <small>{email}</small>
                {contact.phone ? <a href={`tel:${contact.phone}`}><Phone size={16} aria-hidden="true" /> {contact.phone}</a> : null}
              </div>
              <div className="w-list-end">
                <b>{money(contact.spent, restaurant.currency)}</b>
                <small>{contact.orders} {contact.orders === 1 ? "order" : "orders"}, {contact.bookings} {contact.bookings === 1 ? "booking" : "bookings"}</small>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
