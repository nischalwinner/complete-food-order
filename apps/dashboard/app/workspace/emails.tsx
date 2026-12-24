"use client";

import { type FormEvent, useState } from "react";
import { Btn, Empty, Field, Input, LoadState, Pill, Sheet, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";
import { ViewHead } from "./view-head";

type EmailStatus = "QUEUED" | "SENT" | "FAILED" | "NOT_CONFIGURED";
type Message = { id: string; toEmail: string; subject: string; body: string; status: EmailStatus; error: string | null; createdAt: string };
const STATUS: Record<EmailStatus, { label: string; tone: "green" | "amber" | "red" | "grey" }> = {
  SENT: { label: "Sent", tone: "green" },
  QUEUED: { label: "Sending", tone: "grey" },
  FAILED: { label: "Not sent", tone: "red" },
  NOT_CONFIGURED: { label: "Not sent", tone: "amber" }
};

export function EmailsView({ recipients }: { recipients: string[] }): JSX.Element {
  const { restaurant } = useWorkspace();
  const notice = useNotice();
  const log = useLoad<{ configured: boolean; messages: Message[] }>(`/emails?restaurantId=${restaurant.id}`, 15_000);
  const [to, setTo] = useState(recipients.join(", "));
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Message | null>(null);

  const templates = [
    { name: "Thank you", subject: `Thank you from ${restaurant.name}`, body: `Hello,\n\nThank you for visiting us. We hope you enjoyed your meal and we'd love to see you again soon.\n\n${restaurant.name}` },
    { name: "Large group", subject: "Your group booking", body: `Hello,\n\nThank you for asking about a group booking. Please reply with the date, time and number of guests, and any dietary needs, and we'll confirm a table for you.\n\n${restaurant.name}` },
    { name: "Change to opening", subject: "A change to our opening hours", body: `Hello,\n\nWe're writing because you have a booking with us. Our opening hours are changing on [date]: we'll be open from [time] to [time]. Please reply if this affects your visit.\n\n${restaurant.name}` }
  ];

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    const addresses = Array.from(new Set(to.split(/[\s,;]+/).filter(Boolean)));
    setBusy(true);
    await notice.attempt(async () => {
      const results = await send<Message[]>("POST", "/emails", { restaurantId: restaurant.id, to: addresses, subject: subject.trim(), body: body.trim() });
      const failed = results.filter((entry) => entry.status !== "SENT").length;
      await log.reload();
      if (failed) throw new Error(`${failed} of ${results.length} emails couldn't be sent. Open them below to see why.`);
      notice.say(results.length === 1 ? "Email sent" : `${results.length} emails sent`);
      setTo("");
      setSubject("");
      setBody("");
    });
    setBusy(false);
  }

  return (
    <>
      <ViewHead title="Emails" note="Order, booking and receipt emails go out on their own and are listed here too." />
      {log.data && !log.data.configured ? <p className="w-callout w-callout-warn"><strong>Email isn&apos;t set up yet.</strong> Messages are saved here but not delivered. Add your email provider&apos;s SMTP details on the server, then resend them.</p> : null}
      <div className="w-email">
        <form className="w-panel" onSubmit={(event) => void submit(event)}>
          <h2>New email</h2>
          <Field label="To" hint="Up to 25 addresses. Each person gets their own copy."><textarea className="w-input" required rows={2} value={to} onChange={(event) => setTo(event.target.value)} /></Field>
          <div className="w-field">
            <span className="w-label">Start from</span>
            <div className="w-choice">{templates.map((template) => <button key={template.name} type="button" onClick={() => { setSubject(template.subject); setBody(template.body); }}>{template.name}</button>)}</div>
          </div>
          <Field label="Subject"><Input required maxLength={180} value={subject} onChange={(event) => setSubject(event.target.value)} /></Field>
          <Field label="Message"><textarea className="w-input" required rows={9} maxLength={5000} value={body} onChange={(event) => setBody(event.target.value)} /></Field>
          <Btn tone="main" size="large" type="submit" wide disabled={busy}>{busy ? "Sending…" : "Send email"}</Btn>
        </form>
        <section>
          <h2>Recent emails</h2>
          {!log.data ? <LoadState error={log.error} retry={() => void log.reload()} what="your emails" /> : null}
          {log.data?.messages.length === 0 ? <Empty title="No emails yet" /> : null}
          <ul className="w-list">
            {log.data?.messages.map((message) => (
              <li key={message.id}>
                <button type="button" className="w-list-btn" onClick={() => setOpen(message)}>
                  <div><strong>{message.subject}</strong><small>{message.toEmail}, {new Date(message.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short", timeZone: restaurant.timezone })}</small></div>
                  <Pill tone={STATUS[message.status].tone}>{STATUS[message.status].label}</Pill>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {open ? (
        <Sheet title={open.subject} onClose={() => setOpen(null)} footer={open.status === "SENT" ? null : (
          <Btn tone="main" size="large" wide onClick={() => {
            void notice.attempt(async () => {
              const result = await send<Message>("POST", `/emails/${open.id}/resend`);
              if (result.status !== "SENT") throw new Error(result.error ?? "It couldn't be sent.");
            }, "Email sent").then(() => { setOpen(null); void log.reload(); });
          }}>Send again</Btn>
        )}>
          <p>To {open.toEmail}</p>
          {open.error ? <p className="w-callout w-callout-warn">{open.error}</p> : null}
          <p className="w-prewrap">{open.body}</p>
        </Sheet>
      ) : null}
    </>
  );
}
