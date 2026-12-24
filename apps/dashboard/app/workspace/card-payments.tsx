"use client";

import { useMemo, useState } from "react";
import { Btn, Field, Pill, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";

type State = "UNAVAILABLE" | "NONE" | "UNFINISHED" | "CHECKING" | "READY";

const COUNTRIES = "AE AT AU BE BG BR CA CH CY CZ DE DK EE ES FI FR GB GI GR HK HR HU IE IT JP LI LT LU LV MT MX MY NL NO NZ PL PT RO SE SG SI SK TH US".split(" ");
const BY_CURRENCY: Record<string, string> = {
  AED: "AE", AUD: "AU", BRL: "BR", CAD: "CA", CHF: "CH", CZK: "CZ", DKK: "DK", GBP: "GB", HKD: "HK", HUF: "HU", JPY: "JP", MXN: "MX", MYR: "MY", NOK: "NO", NZD: "NZ", PLN: "PL", RON: "RO", SEK: "SE", SGD: "SG", THB: "TH", USD: "US"
};

/** Connects the restaurant's own Stripe account, so guests' card payments go straight to it. */
export function CardPayments(): JSX.Element {
  const { restaurant } = useWorkspace();
  const notice = useNotice();
  const account = useLoad<{ state: State }>(`/payment-accounts/${restaurant.id}`);
  const [country, setCountry] = useState(BY_CURRENCY[restaurant.currency] ?? "");
  const [busy, setBusy] = useState(false);
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames(undefined, { type: "region" });
    return COUNTRIES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name));
  }, []);
  const state = account.data?.state;

  async function connect(): Promise<void> {
    setBusy(true);
    const worked = await notice.attempt(async () => window.location.assign((await send<{ url: string }>("POST", `/payment-accounts/${restaurant.id}`, { country })).url));
    if (!worked) setBusy(false);
  }

  return (
    <section className="w-panel">
      <h2>Online card payments {state === "READY" ? <Pill tone="green">On</Pill> : state ? <Pill tone="amber">{state === "CHECKING" ? "Being checked" : "Not set up"}</Pill> : null}</h2>
      {account.error ? <><p role="alert">{account.error}</p><Btn onClick={() => void account.reload()}>Try again</Btn></> : null}
      {state === "UNAVAILABLE" ? <p>Card payments aren&apos;t available on this system yet. Guests pay when they collect or arrive.</p> : null}
      {state === "NONE" ? (
        <>
          <p>Connect your own Stripe account. Guests&apos; payments go straight to it, and Stripe pays them into your bank. Stripe charges you its card fees.</p>
          <Field label="Where your business is registered" hint="This can't be changed later.">
            <select className="w-input" value={country} onChange={(event) => setCountry(event.target.value)}>
              <option value="">Choose a country</option>
              {countries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
            </select>
          </Field>
          <Btn tone="main" disabled={!country || busy} onClick={() => void connect()}>Set up card payments</Btn>
        </>
      ) : null}
      {state === "UNFINISHED" ? <><p>Stripe still needs some details before you can take cards.</p><Btn tone="main" disabled={busy} onClick={() => void connect()}>Continue on Stripe</Btn></> : null}
      {state === "CHECKING" ? <><p>Stripe is checking your details. If it needs anything else, it will say so there.</p><div className="w-row w-wrap"><Btn onClick={() => void account.reload()}>Check again</Btn><Btn disabled={busy} onClick={() => void connect()}>Open Stripe</Btn></div></> : null}
      {state === "READY" ? <><p>Guests can pay by card online. The money goes to your own Stripe account. See payouts, fees and refunds in your Stripe Dashboard.</p><a className="w-btn w-btn-plain" href="https://dashboard.stripe.com" target="_blank" rel="noreferrer">Open Stripe Dashboard</a></> : null}
    </section>
  );
}
