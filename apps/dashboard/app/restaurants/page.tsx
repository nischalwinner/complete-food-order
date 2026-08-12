"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch } from "../lib/api";

type Restaurant = {
  id: string;
  name: string;
  slug: string;
  currency?: string | null;
  timezone?: string | null;
};

type RestaurantForm = {
  name: string;
  slug: string;
  timezone: string;
  currency: string;
};

export default function RestaurantsPage(): JSX.Element {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [form, setForm] = useState<RestaurantForm>({ name: "", slug: "", timezone: "Europe/London", currency: "GBP" });
  const [submitting, setSubmitting] = useState(false);

  async function loadRestaurants(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Restaurant[]>("/restaurants");
      setRestaurants(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load restaurants");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const storedRestaurantId = window.localStorage.getItem("selectedRestaurantId");
    if (storedRestaurantId) {
      setSelectedRestaurantId(storedRestaurantId);
    }
    void loadRestaurants();
  }, []);

  function handleSelectRestaurant(restaurantId: string): void {
    setSelectedRestaurantId(restaurantId);
    window.localStorage.setItem("selectedRestaurantId", restaurantId);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch<Restaurant>("/restaurants", {
        method: "POST",
        body: JSON.stringify(form)
      });
      setForm({ name: "", slug: "", timezone: "Europe/London", currency: "GBP" });
      await loadRestaurants();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create restaurant");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER"]}>
      <AppShell title="Restaurants" description="Create and review restaurant tenants for the platform.">
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "0.75rem", marginBottom: "1.5rem", maxWidth: "480px" }}>
          <label>
            <div>Name</div>
            <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Slug</div>
            <input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Timezone</div>
            <input value={form.timezone} onChange={(event) => setForm({ ...form, timezone: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Currency</div>
            <input value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <button type="submit" disabled={submitting} style={{ padding: "0.7rem 1rem", cursor: "pointer" }}>
            {submitting ? "Creating…" : "Create restaurant"}
          </button>
        </form>

        {loading ? <p>Loading restaurants…</p> : null}
        {error ? <p style={{ color: "#b91c1c" }}>{error}</p> : null}

        <div style={{ marginBottom: "0.5rem", color: "#334155" }}>
         {selectedRestaurantId ? `Selected restaurant: ${selectedRestaurantId}` : "Select a restaurant to use in branch setup."}
        </div>
        <ul style={{ display: "grid", gap: "0.7rem", paddingLeft: "1rem" }}>
         {restaurants.map((restaurant) => {
           const isSelected = selectedRestaurantId === restaurant.id;
           return (
             <li key={restaurant.id} style={{ background: "white", padding: "0.8rem", borderRadius: "8px", border: `1px solid ${isSelected ? "#2563eb" : "#e2e8f0"}` }}>
               <button type="button" onClick={() => handleSelectRestaurant(restaurant.id)} style={{ width: "100%", textAlign: "left", background: "transparent", border: "none", padding: 0, cursor: "pointer", color: "inherit" }}>
                 <strong>{restaurant.name}</strong> — {restaurant.slug}
                 <div style={{ color: "#64748b" }}>
                   Currency: {restaurant.currency ?? "USD"}, Timezone: {restaurant.timezone ?? "UTC"}
                 </div>
                 {isSelected ? <div style={{ color: "#2563eb", fontWeight: 600 }}>Selected</div> : null}
               </button>
             </li>
           );
         })}
        </ul>
      </AppShell>
    </AuthGuard>
  );
}
