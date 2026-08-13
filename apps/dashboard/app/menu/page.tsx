"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch, getAccessToken } from "../lib/api";

type MenuCategory = {
  id: string;
  name: string;
  slug: string;
  branchId?: string | null;
  description?: string | null;
  isActive: boolean;
};

type CategoryForm = {
  name: string;
  description: string;
  branchId: string;
  isActive: boolean;
};

export default function MenuPage(): JSX.Element {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<CategoryForm>({ name: "", description: "", branchId: "", isActive: true });

  async function loadCategories(selectedRestaurantId: string): Promise<void> {
    setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<MenuCategory[]>(`/menu/categories/${selectedRestaurantId}`);
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load menu categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const token = getAccessToken();
    const selectedRestaurantId = window.localStorage.getItem("selectedRestaurantId");

    if (!token) {
      setError("Sign in to load the live menu API.");
      setLoading(false);
      return;
    }

    if (!selectedRestaurantId) {
      setError("Select a restaurant from the Restaurants page to load menu data.");
      setLoading(false);
      return;
    }

    setRestaurantId(selectedRestaurantId);
    void loadCategories(selectedRestaurantId);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (!restaurantId) {
      setError("Select a restaurant before creating a menu category.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await apiFetch(`/menu/categories/${restaurantId}`, {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          description: form.description || undefined,
          branchId: form.branchId || undefined,
          isActive: form.isActive
        })
      });

      setForm({ name: "", description: "", branchId: "", isActive: true });
      await loadCategories(restaurantId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create menu category");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthGuard allowedRoles={["CUSTOMER", "SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH", "KITCHEN", "DRIVER"]}>
      <AppShell title="Menu Management" description="Create categories and review live menu data for the selected restaurant.">
        {restaurantId ? (
          <div style={{ color: "#334155", marginBottom: "1rem" }}>Selected restaurant: {restaurantId}</div>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "0.75rem", marginBottom: "1.5rem", maxWidth: "480px" }}>
          <label>
            <div>Category name</div>
            <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Description</div>
            <input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Branch ID (optional)</div>
            <input value={form.branchId} onChange={(event) => setForm({ ...form, branchId: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
            Active
          </label>
          <button type="submit" disabled={submitting || !restaurantId} style={{ padding: "0.7rem 1rem", cursor: "pointer" }}>
            {submitting ? "Creating…" : "Create category"}
          </button>
        </form>

        {loading && <p>Loading menu categories…</p>}
        {error && <p style={{ color: "#b91c1c" }}>{error}</p>}

        {!loading && !error && categories.length === 0 && <p>No categories found yet.</p>}

        <ul style={{ paddingLeft: "1.2rem", lineHeight: 1.6 }}>
          {categories.map((category) => (
            <li key={category.id}>
              <strong>{category.name}</strong> {category.isActive ? "" : "(inactive)"}
              {category.description ? <span> — {category.description}</span> : null}
              <div style={{ color: "#64748b" }}>Slug: {category.slug}</div>
              {category.branchId ? <div style={{ color: "#64748b" }}>Branch: {category.branchId}</div> : null}
            </li>
          ))}
        </ul>
      </AppShell>
    </AuthGuard>
  );
}
