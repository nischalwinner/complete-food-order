"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch } from "../lib/api";

type Branch = {
  id: string;
  restaurantId: string;
  name: string;
  code: string;
  city?: string | null;
  country?: string | null;
};

type BranchForm = {
  restaurantId: string;
  name: string;
  code: string;
  city: string;
  country: string;
};

export default function BranchesPage(): JSX.Element {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<BranchForm>({ restaurantId: "", name: "", code: "", city: "", country: "" });
  const [submitting, setSubmitting] = useState(false);

  async function loadBranches(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Branch[]>("/branches");
      setBranches(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load branches");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const storedRestaurantId = window.localStorage.getItem("selectedRestaurantId");
    if (storedRestaurantId) {
      setForm((current) => ({ ...current, restaurantId: storedRestaurantId }));
    }
    void loadBranches();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch<Branch>(`/branches/${form.restaurantId}`, {
        method: "POST",
        body: JSON.stringify({ name: form.name, code: form.code, city: form.city, country: form.country })
      });
      setForm({ restaurantId: "", name: "", code: "", city: "", country: "" });
      await loadBranches();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create branch");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER"]}>
      <AppShell title="Branches" description="Create branches under restaurant tenants and track their locations.">
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "0.75rem", marginBottom: "1.5rem", maxWidth: "480px" }}>
          <label>
            <div>Restaurant ID</div>
            <input value={form.restaurantId} onChange={(event) => setForm({ ...form, restaurantId: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Name</div>
            <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Code</div>
            <input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>City</div>
            <input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Country</div>
            <input value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <button type="submit" disabled={submitting} style={{ padding: "0.7rem 1rem", cursor: "pointer" }}>
            {submitting ? "Creating…" : "Create branch"}
          </button>
        </form>

        {loading ? <p>Loading branches…</p> : null}
        {error ? <p style={{ color: "#b91c1c" }}>{error}</p> : null}

        <ul style={{ display: "grid", gap: "0.7rem", paddingLeft: "1rem" }}>
          {branches.map((branch) => (
            <li key={branch.id} style={{ background: "white", padding: "0.8rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <strong>{branch.name}</strong> — {branch.code}
              <div style={{ color: "#64748b" }}>
                {branch.city ?? "Unknown city"}, {branch.country ?? "Unknown country"}
              </div>
            </li>
          ))}
        </ul>
      </AppShell>
    </AuthGuard>
  );
}
