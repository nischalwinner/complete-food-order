"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch } from "../lib/api";

type Reservation = {
  id: string;
  restaurantId: string;
  branchId?: string | null;
  tableId?: string | null;
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  partySize: number;
  reservationDate: string;
  durationMinutes: number;
  status?: string | null;
  notes?: string | null;
};

type ReservationForm = {
  restaurantId: string;
  branchId: string;
  tableId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  partySize: string;
  reservationTime: string;
  durationMinutes: string;
  status: string;
  notes: string;
};

export default function ReservationsPage(): JSX.Element {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<ReservationForm>({
    restaurantId: "",
    branchId: "",
    tableId: "",
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    partySize: "2",
    reservationTime: "",
    durationMinutes: "90",
    status: "PENDING",
    notes: ""
  });

  async function loadReservations(restaurantId?: string | null): Promise<void> {
    setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<Reservation[]>("/reservations");
      const items = Array.isArray(data) ? data : [];
      const filtered = restaurantId ? items.filter((reservation) => reservation.restaurantId === restaurantId) : items;
      setReservations(filtered);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load reservations");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const storedRestaurantId = window.localStorage.getItem("selectedRestaurantId");
    if (storedRestaurantId) {
      setSelectedRestaurantId(storedRestaurantId);
      setForm((current) => ({ ...current, restaurantId: storedRestaurantId }));
    }
    void loadReservations(storedRestaurantId);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    const restaurantId = selectedRestaurantId ?? form.restaurantId;
    if (!restaurantId) {
      setError("Select a restaurant before creating a reservation.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await apiFetch<Reservation>("/reservations", {
        method: "POST",
        body: JSON.stringify({
          restaurantId,
          branchId: form.branchId || undefined,
          tableId: form.tableId || undefined,
          customerName: form.customerName,
          customerEmail: form.customerEmail || undefined,
          customerPhone: form.customerPhone || undefined,
          partySize: Number(form.partySize),
          reservationTime: form.reservationTime,
          durationMinutes: Number(form.durationMinutes),
          status: form.status,
          notes: form.notes || undefined
        })
      });

      setForm((current) => ({
        ...current,
        branchId: "",
        tableId: "",
        customerName: "",
        customerEmail: "",
        customerPhone: "",
        partySize: "2",
        reservationTime: "",
        durationMinutes: "90",
        status: "PENDING",
        notes: ""
      }));

      await loadReservations(restaurantId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create reservation");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH", "KITCHEN", "DRIVER", "CUSTOMER"]}>
      <AppShell title="Reservations" description="Create and review reservations for the selected restaurant.">
        {selectedRestaurantId ? (
          <div style={{ color: "#334155", marginBottom: "1rem" }}>Selected restaurant: {selectedRestaurantId}</div>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "0.75rem", marginBottom: "1.5rem", maxWidth: "560px" }}>
          <label>
            <div>Customer name</div>
            <input value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Customer email</div>
            <input value={form.customerEmail} onChange={(event) => setForm({ ...form, customerEmail: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Customer phone</div>
            <input value={form.customerPhone} onChange={(event) => setForm({ ...form, customerPhone: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <label>
              <div>Party size</div>
              <input type="number" min={1} value={form.partySize} onChange={(event) => setForm({ ...form, partySize: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
            </label>
            <label>
              <div>Duration (minutes)</div>
              <input type="number" min={30} step={15} value={form.durationMinutes} onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
            </label>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <label>
              <div>Branch ID</div>
              <input value={form.branchId} onChange={(event) => setForm({ ...form, branchId: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
            </label>
            <label>
              <div>Table ID</div>
              <input value={form.tableId} onChange={(event) => setForm({ ...form, tableId: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
            </label>
          </div>
          <label>
            <div>Reservation time</div>
            <input type="datetime-local" value={form.reservationTime} onChange={(event) => setForm({ ...form, reservationTime: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Status</div>
            <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} style={{ width: "100%", padding: "0.6rem" }}>
              <option value="PENDING">PENDING</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="SEATED">SEATED</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </label>
          <label>
            <div>Notes</div>
            <textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} style={{ width: "100%", padding: "0.6rem", minHeight: "90px" }} />
          </label>
          <button type="submit" disabled={submitting || !(selectedRestaurantId ?? form.restaurantId)} style={{ padding: "0.7rem 1rem", cursor: "pointer" }}>
            {submitting ? "Creating…" : "Create reservation"}
          </button>
        </form>

        {loading ? <p>Loading reservations…</p> : null}
        {error ? <p style={{ color: "#b91c1c" }}>{error}</p> : null}

        <ul style={{ display: "grid", gap: "0.7rem", paddingLeft: "1rem" }}>
          {reservations.map((reservation) => (
            <li key={reservation.id} style={{ background: "white", padding: "0.8rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <strong>{reservation.customerName}</strong> — {reservation.partySize} guests
              <div style={{ color: "#64748b" }}>When: {new Date(reservation.reservationDate).toLocaleString()}</div>
              <div style={{ color: "#64748b" }}>Status: {reservation.status ?? "PENDING"}</div>
              {reservation.branchId ? <div style={{ color: "#64748b" }}>Branch: {reservation.branchId}</div> : null}
              {reservation.tableId ? <div style={{ color: "#64748b" }}>Table: {reservation.tableId}</div> : null}
            </li>
          ))}
        </ul>
      </AppShell>
    </AuthGuard>
  );
}
