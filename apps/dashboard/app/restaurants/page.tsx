"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch } from "../lib/api";
import "./restaurants.css";

type Restaurant = {
  id: string;
  name: string;
  slug: string;
  currency?: string | null;
  timezone?: string | null;
  createdAt?: string;
};

type RestaurantForm = {
  name: string;
  slug: string;
  timezone: string;
  currency: string;
};

type ModalState = {
  isOpen: boolean;
  mode: "create" | "edit";
  restaurantId?: string;
};

export default function RestaurantsPage(): JSX.Element {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [form, setForm] = useState<RestaurantForm>({ name: "", slug: "", timezone: "Europe/London", currency: "GBP" });
  const [submitting, setSubmitting] = useState(false);
  const [modal, setModal] = useState<ModalState>({ isOpen: false, mode: "create" });
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const timezones = ["Europe/London", "Europe/Paris", "America/New_York", "America/Los_Angeles", "Asia/Tokyo", "Australia/Sydney", "UTC"];
  const currencies = ["USD", "GBP", "EUR", "JPY", "AUD", "CAD", "INR"];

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

  function openCreateModal(): void {
    setForm({ name: "", slug: "", timezone: "Europe/London", currency: "GBP" });
    setModal({ isOpen: true, mode: "create" });
  }

  function openEditModal(restaurant: Restaurant): void {
    setForm({
      name: restaurant.name,
      slug: restaurant.slug,
      timezone: restaurant.timezone || "Europe/London",
      currency: restaurant.currency || "GBP"
    });
    setModal({ isOpen: true, mode: "edit", restaurantId: restaurant.id });
  }

  function closeModal(): void {
    setModal({ isOpen: false, mode: "create" });
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Restaurant name is required");
      return;
    }
    if (!form.slug.trim()) {
      setError("Restaurant slug is required");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (modal.mode === "create") {
        await apiFetch("/restaurants", {
          method: "POST",
          body: JSON.stringify(form)
        });
      } else {
        await apiFetch(`/restaurants/${modal.restaurantId}`, {
          method: "PUT",
          body: JSON.stringify(form)
        });
      }

      await loadRestaurants();
      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to ${modal.mode === "create" ? "create" : "update"} restaurant`);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(restaurantId: string): Promise<void> {
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch(`/restaurants/${restaurantId}`, {
        method: "DELETE"
      });
      await loadRestaurants();
      setDeleteConfirm(null);
      if (selectedRestaurantId === restaurantId) {
        setSelectedRestaurantId(null);
        window.localStorage.removeItem("selectedRestaurantId");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete restaurant");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER"]}>
      <AppShell title="Restaurants" description="Create and manage restaurant locations.">
        <div className="restaurants-container">
          {/* Action Bar */}
          <div className="action-bar">
            <button onClick={openCreateModal} className="ui-button ui-button-primary">
              + New Restaurant
            </button>
          </div>

          {/* Alerts */}
          {error && <div className="alert alert-error">{error}</div>}

          {/* Loading State */}
          {loading && <div className="loading-state">Loading restaurants…</div>}

          {/* Empty State */}
          {!loading && restaurants.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">🏪</div>
              <h3>No restaurants yet</h3>
              <p>Create your first restaurant to get started</p>
              <button onClick={openCreateModal} className="ui-button ui-button-primary">
                Create Restaurant
              </button>
            </div>
          )}

          {/* Restaurants Table */}
          {!loading && restaurants.length > 0 && (
            <div className="restaurants-table-container">
              <table className="restaurants-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Slug</th>
                    <th>Timezone</th>
                    <th>Currency</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {restaurants.map((restaurant) => {
                    const isSelected = selectedRestaurantId === restaurant.id;
                    return (
                      <tr key={restaurant.id} className={`restaurant-row ${isSelected ? "selected" : ""}`}>
                        <td>
                          <div className="restaurant-name">{restaurant.name}</div>
                        </td>
                        <td>
                          <code className="slug-badge">{restaurant.slug}</code>
                        </td>
                        <td>{restaurant.timezone || "UTC"}</td>
                        <td>{restaurant.currency || "USD"}</td>
                        <td className="actions-cell">
                          <button
                            onClick={() => handleSelectRestaurant(restaurant.id)}
                            className={`action-btn ${isSelected ? "selected" : ""}`}
                            title={isSelected ? "Selected" : "Select restaurant"}
                          >
                            {isSelected ? "✓ Selected" : "Select"}
                          </button>
                          <button
                            onClick={() => openEditModal(restaurant)}
                            className="action-btn edit"
                            title="Edit restaurant"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(restaurant.id)}
                            className="action-btn delete"
                            title="Delete restaurant"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Create/Edit Modal */}
        {modal.isOpen && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{modal.mode === "create" ? "Create Restaurant" : "Edit Restaurant"}</h2>
                <button onClick={closeModal} className="close-btn">✕</button>
              </div>

              <form onSubmit={handleSubmit} className="restaurant-form">
                <div className="form-group">
                  <label htmlFor="name">Restaurant Name *</label>
                  <input
                    id="name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., The Italian Corner"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="slug">Slug *</label>
                  <input
                    id="slug"
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="e.g., italian-corner"
                    required
                  />
                  <small>Unique identifier for your restaurant URL</small>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="timezone">Timezone</label>
                    <select
                      id="timezone"
                      value={form.timezone}
                      onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                    >
                      {timezones.map((tz) => (
                        <option key={tz} value={tz}>{tz}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="currency">Currency</label>
                    <select
                      id="currency"
                      value={form.currency}
                      onChange={(e) => setForm({ ...form, currency: e.target.value })}
                    >
                      {currencies.map((curr) => (
                        <option key={curr} value={curr}>{curr}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-actions">
                  <button type="button" onClick={closeModal} className="ui-button ui-button-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="ui-button ui-button-primary">
                    {submitting ? "Saving…" : `${modal.mode === "create" ? "Create" : "Update"} Restaurant`}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
            <div className="modal-content modal-small" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Delete Restaurant?</h3>
              </div>
              <p>Are you sure you want to delete this restaurant? This action cannot be undone.</p>
              <div className="form-actions">
                <button onClick={() => setDeleteConfirm(null)} className="ui-button ui-button-secondary">
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  disabled={submitting}
                  className="ui-button ui-button-danger"
                >
                  {submitting ? "Deleting…" : "Delete Restaurant"}
                </button>
              </div>
            </div>
          </div>
        )}
      </AppShell>
    </AuthGuard>
  );
}
