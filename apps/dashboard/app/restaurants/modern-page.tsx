"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { ModernTable, ModernForm, FormField, FormInput } from "../components/modern-forms";
import { PageHeader, ModernButton, EmptyState } from "../components/modern-ui";
import { Modal, ModernSearch, FilterBadge, StatusBadge, useToast } from "../components/modern-advanced";
import { apiFetch, clearAuthTokens } from "../lib/api";
import { useRouter } from "next/navigation";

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

export default function RestaurantsPage(): JSX.Element {
  const router = useRouter();
  const { addToast } = useToast();
  
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [form, setForm] = useState<RestaurantForm>({
    name: "",
    slug: "",
    timezone: "Europe/London",
    currency: "GBP"
  });
  const [submitting, setSubmitting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const timezones = [
    "Europe/London",
    "Europe/Paris",
    "America/New_York",
    "America/Los_Angeles",
    "Asia/Tokyo",
    "Australia/Sydney",
    "UTC"
  ];
  const currencies = ["USD", "GBP", "EUR", "JPY", "AUD", "CAD", "INR"];

  const filteredRestaurants = restaurants.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const loadRestaurants = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Restaurant[]>("/restaurants");
      setRestaurants(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err instanceof Error && err.message.includes("401")) {
        clearAuthTokens();
        router.push("/login");
      } else {
        setError(err instanceof Error ? err.message : "Unable to load restaurants");
        addToast("Failed to load restaurants", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [addToast, router]);

  useEffect(() => {
    void loadRestaurants();
  }, [loadRestaurants]);

  function openCreateModal(): void {
    setForm({
      name: "",
      slug: "",
      timezone: "Europe/London",
      currency: "GBP"
    });
    setEditingId(null);
    setModalOpen(true);
  }

  function openEditModal(restaurant: Restaurant): void {
    setForm({
      name: restaurant.name,
      slug: restaurant.slug,
      timezone: restaurant.timezone || "Europe/London",
      currency: restaurant.currency || "GBP"
    });
    setEditingId(restaurant.id);
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();

    if (!form.name.trim()) {
      addToast("Restaurant name is required", "error");
      return;
    }
    if (!form.slug.trim()) {
      addToast("Restaurant slug is required", "error");
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await apiFetch(`/restaurants/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(form)
        });
        addToast("Restaurant updated successfully", "success");
      } else {
        await apiFetch("/restaurants", {
          method: "POST",
          body: JSON.stringify(form)
        });
        addToast("Restaurant created successfully", "success");
      }
      await loadRestaurants();
      setModalOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Operation failed";
      addToast(message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string): Promise<void> {
    setSubmitting(true);
    try {
      await apiFetch(`/restaurants/${id}`, { method: "DELETE" });
      await loadRestaurants();
      setDeleteConfirm(null);
      addToast("Restaurant deleted successfully", "success");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Delete failed";
      addToast(message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <ModernHeader title="Restaurants" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          {/* Header Section */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: "2rem",
              gap: "2rem"
            }}
          >
            <div>
              <h1
                style={{
                  margin: "0 0 0.5rem 0",
                  fontSize: "2rem",
                  fontWeight: 700,
                  color: "#0f172a"
                }}
              >
                🏪 Restaurants
              </h1>
              <p style={{ margin: 0, color: "#64748b", fontSize: "0.95rem" }}>
                Manage all your restaurant locations and settings
              </p>
            </div>
            <ModernButton
              variant="primary"
              onClick={openCreateModal}
              style={{ minWidth: "140px" }}
            >
              + New Restaurant
            </ModernButton>
          </div>

          {/* Search Section */}
          <div
            style={{
              marginBottom: "1.5rem",
              display: "flex",
              gap: "1rem",
              alignItems: "center",
              flexWrap: "wrap"
            }}
          >
            <div style={{ flex: 1, minWidth: "250px" }}>
              <ModernSearch
                placeholder="Search by name or slug..."
                value={searchQuery}
                onChange={setSearchQuery}
              />
            </div>
            {restaurants.length > 0 && (
              <div style={{ fontSize: "0.9rem", color: "#64748b" }}>
                Found <span style={{ fontWeight: 700, color: "#0f172a" }}>{filteredRestaurants.length}</span> of{" "}
                <span style={{ fontWeight: 700, color: "#0f172a" }}>{restaurants.length}</span> restaurants
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div
              style={{
                background: "#fee2e2",
                border: "1px solid #fecaca",
                color: "#991b1b",
                padding: "1rem",
                borderRadius: "0.75rem",
                marginBottom: "1.5rem",
                fontSize: "0.9rem"
              }}
            >
              ⚠️ {error}
            </div>
          )}

          {/* Restaurants Table */}
          {loading ? (
            <div
              style={{
                background: "white",
                borderRadius: "0.875rem",
                padding: "3rem",
                textAlign: "center",
                color: "#94a3b8"
              }}
            >
              ⏳ Loading restaurants...
            </div>
          ) : filteredRestaurants.length === 0 ? (
            <EmptyState
              icon="🏪"
              title={searchQuery ? "No restaurants found" : "No restaurants yet"}
              description={
                searchQuery
                  ? "Try adjusting your search criteria"
                  : "Create your first restaurant to get started"
              }
              action={<ModernButton onClick={openCreateModal}>Create Restaurant</ModernButton>}
            />
          ) : (
            <div
              style={{
                background: "white",
                borderRadius: "0.875rem",
                overflow: "hidden",
                border: "1px solid #e2e8f0"
              }}
            >
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse"
                }}
              >
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                    <th
                      style={{
                        padding: "1rem 1.5rem",
                        textAlign: "left",
                        fontSize: "0.875rem",
                        fontWeight: 700,
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em"
                      }}
                    >
                      Restaurant
                    </th>
                    <th
                      style={{
                        padding: "1rem 1.5rem",
                        textAlign: "left",
                        fontSize: "0.875rem",
                        fontWeight: 700,
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em"
                      }}
                    >
                      Timezone
                    </th>
                    <th
                      style={{
                        padding: "1rem 1.5rem",
                        textAlign: "left",
                        fontSize: "0.875rem",
                        fontWeight: 700,
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em"
                      }}
                    >
                      Currency
                    </th>
                    <th
                      style={{
                        padding: "1rem 1.5rem",
                        textAlign: "center",
                        fontSize: "0.875rem",
                        fontWeight: 700,
                        color: "#64748b",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em"
                      }}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRestaurants.map((restaurant, idx) => (
                    <tr
                      key={restaurant.id}
                      style={{
                        borderBottom: "1px solid #e2e8f0",
                        background: idx % 2 === 0 ? "white" : "#f8fafc",
                        transition: "background 0.2s"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "#f1f5f9";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = idx % 2 === 0 ? "white" : "#f8fafc";
                      }}
                    >
                      <td style={{ padding: "1rem 1.5rem" }}>
                        <div>
                          <div style={{ fontWeight: 600, color: "#0f172a" }}>
                            {restaurant.name}
                          </div>
                          <div style={{ fontSize: "0.85rem", color: "#94a3b8" }}>
                            {restaurant.slug}
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "1rem 1.5rem", color: "#1e293b" }}>
                        {restaurant.timezone || "—"}
                      </td>
                      <td style={{ padding: "1rem 1.5rem", color: "#1e293b" }}>
                        {restaurant.currency || "—"}
                      </td>
                      <td style={{ padding: "1rem 1.5rem", textAlign: "center" }}>
                        <div
                          style={{
                            display: "flex",
                            gap: "0.5rem",
                            justifyContent: "center"
                          }}
                        >
                          <button
                            onClick={() => openEditModal(restaurant)}
                            style={{
                              background: "#f97316",
                              color: "white",
                              border: "none",
                              borderRadius: "0.5rem",
                              padding: "0.5rem 1rem",
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              transition: "all 0.2s"
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = "#ea580c";
                              e.currentTarget.style.transform = "scale(1.05)";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = "#f97316";
                              e.currentTarget.style.transform = "scale(1)";
                            }}
                          >
                            ✎ Edit
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(restaurant.id)}
                            style={{
                              background: "#ef4444",
                              color: "white",
                              border: "none",
                              borderRadius: "0.5rem",
                              padding: "0.5rem 1rem",
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              transition: "all 0.2s"
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = "#dc2626";
                              e.currentTarget.style.transform = "scale(1.05)";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = "#ef4444";
                              e.currentTarget.style.transform = "scale(1)";
                            }}
                          >
                            🗑 Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        title={editingId ? "Edit Restaurant" : "Create Restaurant"}
        onClose={() => setModalOpen(false)}
        size="md"
        footer={
          <>
            <ModernButton
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={submitting}
            >
              Cancel
            </ModernButton>
            <ModernButton
              variant="primary"
              onClick={(e) => {
                handleSubmit(e as any);
              }}
              disabled={submitting}
            >
              {submitting ? "Saving..." : editingId ? "Update" : "Create"}
            </ModernButton>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          <FormField label="Restaurant Name" required>
            <FormInput
              placeholder="Restaurant name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </FormField>

          <FormField label="Slug" required>
            <FormInput
              placeholder="restaurant-slug"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              required
            />
          </FormField>

          <FormField label="Timezone" required>
            <select
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              style={{
                width: "100%",
                padding: "0.75rem 1rem",
                border: "1px solid #cbd5e1",
                borderRadius: "0.5rem",
                fontSize: "0.9rem",
                fontFamily: "inherit"
              }}
            >
              {timezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Currency" required>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              style={{
                width: "100%",
                padding: "0.75rem 1rem",
                border: "1px solid #cbd5e1",
                borderRadius: "0.5rem",
                fontSize: "0.9rem",
                fontFamily: "inherit"
              }}
            >
              {currencies.map((curr) => (
                <option key={curr} value={curr}>
                  {curr}
                </option>
              ))}
            </select>
          </FormField>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteConfirm}
        title="Delete Restaurant"
        onClose={() => setDeleteConfirm(null)}
        footer={
          <>
            <ModernButton
              variant="secondary"
              onClick={() => setDeleteConfirm(null)}
              disabled={submitting}
            >
              Cancel
            </ModernButton>
            <ModernButton
              variant="danger"
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
              disabled={submitting}
            >
              {submitting ? "Deleting..." : "Delete"}
            </ModernButton>
          </>
        }
      >
        <p style={{ color: "#64748b", marginBottom: "1rem" }}>
          Are you sure you want to delete this restaurant? This action cannot be undone.
        </p>
      </Modal>
    </>
  );
}
