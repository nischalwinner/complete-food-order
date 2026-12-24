"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { AccountPage } from "../kit/account-page";
import { Btn, Field, Input } from "../kit/kit";
import { clearAuthTokens, send } from "../lib/api";

export default function SetPasswordPage(): JSX.Element {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setToken(window.location.hash.slice(1)), []);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await send("POST", "/auth/set-password", { token, password });
      // Someone else may still be signed in on this device.
      clearAuthTokens();
      setDone(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "That didn't work. Please try again.");
    }
    setBusy(false);
  }

  if (done) return <AccountPage title="Your password is set"><p className="w-field">You can sign in with it now.</p><Btn tone="main" size="large" wide onClick={() => router.replace("/login")}>Go to sign in</Btn></AccountPage>;
  return (
    <AccountPage title="Choose your password">
      <form onSubmit={(event) => void submit(event)}>
        <Field label="New password" hint="At least 8 characters."><Input required type="password" minLength={8} maxLength={200} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></Field>
        {error ? <p className="w-callout w-callout-warn w-field" role="alert">{error}</p> : null}
        <Btn tone="main" size="large" wide type="submit" disabled={busy}>{busy ? "Saving…" : "Save password"}</Btn>
      </form>
    </AccountPage>
  );
}
