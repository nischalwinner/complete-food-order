"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { AccountPage } from "../kit/account-page";
import { Btn, Field, Input } from "../kit/kit";
import { send } from "../lib/api";

export default function ForgotPasswordPage(): JSX.Element {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await send("POST", "/auth/forgot-password", { email: email.trim() });
      setSent(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "That didn't work. Please try again.");
    }
    setBusy(false);
  }

  return (
    <AccountPage title="Forgot your password?">
      {sent ? <p className="w-callout w-field" role="status">If {email.trim()} has an account, a link to choose a new password is on its way. It works for 1 hour. If nothing arrives, contact whoever set up your account.</p> : (
        <form onSubmit={(event) => void submit(event)}>
          <Field label="Email"><Input required type="email" inputMode="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
          {error ? <p className="w-callout w-callout-warn w-field" role="alert">{error}</p> : null}
          <Btn tone="main" size="large" wide type="submit" disabled={busy}>Email me a link</Btn>
        </form>
      )}
      <Link className="g-login-link" href="/login">Back to sign in</Link>
    </AccountPage>
  );
}
