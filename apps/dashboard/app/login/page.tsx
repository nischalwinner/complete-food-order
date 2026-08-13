"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { Button, Card, StatusBadge } from "@restaurant-platform/ui";
import { AppShell } from "../components/app-shell";
import { apiFetch, getAccessToken, getRoleFromToken, getRoleLandingPath, setAuthTokens } from "../lib/api";

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
};

type DemoUser = {
  label: string;
  email: string;
  password: string;
};

const demoUsers: DemoUser[] = [
  { label: "Super admin", email: "superadmin@demo-restaurant.com", password: "ChangeMe123!" },
  { label: "Restaurant owner", email: "owner@demo-restaurant.com", password: "ChangeMe123!" },
  { label: "Manager", email: "manager@demo-restaurant.com", password: "ChangeMe123!" },
  { label: "Staff", email: "staff@demo-restaurant.com", password: "ChangeMe123!" },
  { label: "Customer", email: "customer@demo-restaurant.com", password: "ChangeMe123!" }
];

const defaultDemoUser: DemoUser = {
  label: "Restaurant owner",
  email: "owner@demo-restaurant.com",
  password: "ChangeMe123!"
};

export default function LoginPage(): JSX.Element {
  const router = useRouter();
  const [email, setEmail] = useState(defaultDemoUser.email);
  const [password, setPassword] = useState(defaultDemoUser.password);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    const role = getRoleFromToken(token);
    if (token && role) {
      router.replace(getRoleLandingPath(role));
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const payload = await apiFetch<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setAuthTokens(payload.accessToken, payload.refreshToken);
      const role = getRoleFromToken(payload.accessToken);
      router.replace(getRoleLandingPath(role));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }

  function applyDemoUser(user: DemoUser): void {
    setEmail(user.email);
    setPassword(user.password);
    setMessage(`Ready to sign in as ${user.label}.`);
  }

  return (
    <AppShell title="Login" description="Use the seeded demo accounts to test the restaurant platform roles and permissions.">
      <div style={{ display: "grid", gap: "1.25rem", maxWidth: "880px" }}>
        <Card tone="panel" style={{ padding: "1.25rem" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
            {demoUsers.map((user) => (
              <button
                key={user.email}
                type="button"
                onClick={() => applyDemoUser(user)}
                className="ui-button ui-button-secondary"
                style={{ borderRadius: 9999 }}
              >
                {user.label}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "var(--text-500)" }}>
            <StatusBadge tone="info">Demo password</StatusBadge>
            <span>
              Default password for all demo accounts: <strong style={{ color: "var(--text-900)" }}>ChangeMe123!</strong>
            </span>
          </div>
        </Card>

        <Card tone="panel" style={{ padding: "1.5rem", maxWidth: 520 }}>
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: "0.9rem" }}>
            <label>
              <div style={{ marginBottom: 8, color: "var(--text-700)", fontWeight: 600 }}>Email</div>
              <input value={email} onChange={(event) => setEmail(event.target.value)} style={{ width: "100%", padding: "0.72rem 0.8rem", borderRadius: "8px", border: "1px solid var(--slate-200)", background: "var(--surface-100)", color: "var(--text-900)" }} />
            </label>
            <label>
              <div style={{ marginBottom: 8, color: "var(--text-700)", fontWeight: 600 }}>Password</div>
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} style={{ width: "100%", padding: "0.72rem 0.8rem", borderRadius: "8px", border: "1px solid var(--slate-200)", background: "var(--surface-100)", color: "var(--text-900)" }} />
            </label>
            <Button type="submit" variant="primary" fullWidth disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          {message ? <p style={{ marginTop: "1rem", color: "var(--text-700)" }}>{message}</p> : null}
        </Card>
      </div>
    </AppShell>
  );
}
