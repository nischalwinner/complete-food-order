"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import "../guest/guest.css";
import { Btn, Field, Input } from "../kit/kit";
import { APP_NAME, Logo } from "../kit/logo";
import { getAccessToken, getRoleFromToken, getRoleLandingPath, send, setAuthTokens } from "../lib/api";

// Demo accounts exist only in the seeded development database.
const DEMO_PASSWORD = "ChangeMe123!";
const DEMO_ACCOUNTS = [
  { label: "Owner", email: "owner@demo-restaurant.com" },
  { label: "Manager", email: "manager@demo-restaurant.com" },
  { label: "Front of house", email: "staff@demo-restaurant.com" },
  { label: "Kitchen", email: "chef@demo-restaurant.com" }
];

export default function LoginPage(): JSX.Element {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const role = getRoleFromToken(getAccessToken());
    if (role) router.replace(getRoleLandingPath(role));
  }, [router]);

  async function signIn(withEmail: string, withPassword: string): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const tokens = await send<{ accessToken: string; refreshToken: string }>("POST", "/auth/login", { email: withEmail.trim(), password: withPassword });
      setAuthTokens(tokens.accessToken, tokens.refreshToken);
      router.replace(getRoleLandingPath(getRoleFromToken(tokens.accessToken)));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn't sign in. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="g-page g-login">
      <div className="g-login-side"><Link href="/"><Logo size={48} /> {APP_NAME}</Link><p>Ready for service.</p></div>
      <div className="g-login-main">
        <div>
          <h1>Sign in</h1>
          <form onSubmit={(event: FormEvent) => { event.preventDefault(); void signIn(email, password); }}>
            <Field label="Email"><Input required type="email" inputMode="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
            <Field label="Password"><Input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></Field>
            {error ? <p className="w-callout w-callout-warn w-field" role="alert">{error}</p> : null}
            <Btn tone="main" size="large" wide type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Btn>
          </form>
          {process.env.NODE_ENV === "development" ? (
            <details><summary>Use a demo account</summary><div className="w-row w-wrap">{DEMO_ACCOUNTS.map((account) => <Btn key={account.email} disabled={busy} onClick={() => void signIn(account.email, DEMO_PASSWORD)}>{account.label}</Btn>)}</div></details>
          ) : null}
        </div>
      </div>
    </main>
  );
}
