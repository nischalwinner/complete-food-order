import Link from "next/link";
import type { ReactNode } from "react";
import "../guest/guest.css";
import { APP_NAME, Logo } from "./logo";

/** The split screen used for signing in and choosing a password. */
export function AccountPage({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  return (
    <main className="g-page g-login">
      <div className="g-login-side"><Link href="/"><Logo size={48} /> {APP_NAME}</Link><p>Ready for service.</p></div>
      <div className="g-login-main"><div><h1>{title}</h1>{children}</div></div>
    </main>
  );
}
