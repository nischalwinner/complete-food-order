"use client";

import { type FormEvent, useState } from "react";
import { Btn, Empty, Field, Input, LoadState, Pill, Sheet, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";
import { Zones } from "./settings";
import { ViewHead } from "./view-head";

type Client = {
  id: string;
  name: string;
  createdAt: string;
  stripeReady: boolean;
  owner: { firstName: string; lastName: string; email: string; globalRole: string; hasSignedIn: boolean };
};
type Link = { url: string; emailed: boolean };

/** Only for the platform's own admins: every restaurant sold to, and its owner. */
export function ClientsView(): JSX.Element {
  const { selectRestaurant, reloadRestaurants } = useWorkspace();
  const clients = useLoad<Client[]>("/clients");
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<Client | null>(null);
  const refresh = (): void => {
    void clients.reload();
    void reloadRestaurants();
  };
  return (
    <>
      <ViewHead title="Clients" note="Every restaurant on the system. Only platform admins see this."><Btn tone="main" onClick={() => setAdding(true)}>Add client</Btn></ViewHead>
      {!clients.data ? <LoadState error={clients.error} retry={() => void clients.reload()} what="your clients" /> : null}
      {clients.data?.length === 0 ? <Empty title="No clients yet" /> : null}
      <ul className="w-list">
        {clients.data?.map((client) => (
          <li key={client.id}>
            <button type="button" className="w-list-btn" onClick={() => setOpen(client)}>
              <div><strong>{client.name}</strong><small>{ownerName(client)}, {client.owner.email}</small></div>
              <Pill tone={client.stripeReady ? "green" : "grey"}>{client.stripeReady ? "Card payments on" : "No card payments"}</Pill>
              <Pill tone={client.owner.hasSignedIn ? "green" : "amber"}>{client.owner.hasSignedIn ? "Signed in" : "Not signed in yet"}</Pill>
            </button>
          </li>
        ))}
      </ul>
      {adding ? <AddClient onAdded={refresh} onClose={() => setAdding(false)} /> : null}
      {open ? <ClientSheet client={open} onOpen={() => selectRestaurant(open.id)} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function ownerName({ owner }: Client): string {
  return `${owner.firstName} ${owner.lastName}`.trim();
}

function ClientSheet({ client, onOpen, onClose }: { client: Client; onOpen: () => void; onClose: () => void }): JSX.Element {
  const notice = useNotice();
  const [link, setLink] = useState<Link | null>(null);
  const [busy, setBusy] = useState(false);
  const isOwner = client.owner.globalRole === "RESTAURANT_OWNER";
  async function sendLink(): Promise<void> {
    setBusy(true);
    await notice.attempt(async () => setLink(await send<Link>("POST", `/clients/${client.id}/sign-in-link`)));
    setBusy(false);
  }
  return (
    <Sheet title={client.name} onClose={onClose}>
      <p>Owner: {ownerName(client)}, {client.owner.email}</p>
      <div className="w-big-buttons">
        <Btn size="large" onClick={onOpen}>Open this restaurant</Btn>
        {isOwner ? <Btn size="large" disabled={busy} onClick={() => void sendLink()}>Send the owner a password link</Btn> : null}
      </div>
      {link ? <LinkBox link={link} email={client.owner.email} /> : null}
    </Sheet>
  );
}

function LinkBox({ link, email }: { link: Link; email: string }): JSX.Element {
  const notice = useNotice();
  return (
    <div className={`w-callout ${link.emailed ? "" : "w-callout-warn"}`}>
      <p><strong>{link.emailed ? `We emailed the link to ${email}.` : "The email didn't go out, so send this link yourself."}</strong> They use it to choose their password. It works once, for 7 days. Only share it with the owner.</p>
      <div className="w-row">
        <Input readOnly aria-label="Password link" value={link.url} onFocus={(event) => event.currentTarget.select()} />
        <Btn onClick={() => void notice.attempt(() => navigator.clipboard.writeText(link.url), "Link copied")}>Copy</Btn>
      </div>
    </div>
  );
}

function AddClient({ onAdded, onClose }: { onAdded: () => void; onClose: () => void }): JSX.Element {
  const notice = useNotice();
  const [restaurantName, setRestaurantName] = useState("");
  const [currency, setCurrency] = useState("AUD");
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState<{ link: Link | null } | null>(null);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    const worked = await notice.attempt(async () => setAdded(await send<{ link: Link | null }>("POST", "/clients", {
      restaurantName, currency: currency.toUpperCase(), timezone, firstName, email, ...(lastName.trim() ? { lastName } : {})
    })));
    setBusy(false);
    if (worked) onAdded();
  }

  if (added) {
    return (
      <Sheet title={`${restaurantName} is ready`} onClose={onClose} footer={<Btn tone="main" size="large" wide onClick={onClose}>Done</Btn>}>
        {added.link ? <LinkBox link={added.link} email={email} /> : <p>{firstName} already has an owner account, so the new restaurant is there next time they sign in.</p>}
        <p>Next, the owner adds their menu, tables and opening hours, and sets up card payments in Settings.</p>
      </Sheet>
    );
  }
  return (
    <Sheet title="Add client" onClose={onClose} footer={<Btn tone="main" size="large" wide type="submit" form="client-form" disabled={busy}>Add client</Btn>}>
      <form id="client-form" onSubmit={(event) => void submit(event)}>
        <Field label="Restaurant name"><Input required maxLength={100} autoComplete="off" value={restaurantName} onChange={(event) => setRestaurantName(event.target.value)} /></Field>
        <div className="w-cols">
          <Field label="Currency"><Input required pattern="[A-Za-z]{3}" maxLength={3} value={currency} onChange={(event) => setCurrency(event.target.value)} /></Field>
          <Field label="Time zone"><Zones value={timezone} onChange={setTimezone} /></Field>
        </div>
        <div className="w-cols">
          <Field label="Owner's first name"><Input required maxLength={60} autoComplete="off" value={firstName} onChange={(event) => setFirstName(event.target.value)} /></Field>
          <Field label="Owner's last name"><Input maxLength={60} autoComplete="off" value={lastName} onChange={(event) => setLastName(event.target.value)} /></Field>
        </div>
        <Field label="Owner's email" hint="They'll get a link to choose their own password."><Input required type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
      </form>
    </Sheet>
  );
}
