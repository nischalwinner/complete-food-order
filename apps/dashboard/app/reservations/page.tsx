"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { AuthGuard } from "../components/auth-guard";
import { ModernHeader } from "../components/modern-header";
import { apiFetch, clearAuthTokens } from "../lib/api";

type Reservation = {
  id: string;
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  partySize: number;
  reservationDate: string;
  durationMinutes: number;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";
  table?: { tableNumber?: string | null; name?: string | null } | null;
  notes?: string | null;
};

type Restaurant = {
  id: string;
  name: string;
};

type Table = {
  id: string;
  tableNumber: string;
  name?: string | null;
  capacity: number;
  status: string;
};

export default function ReservationsPage(): JSX.Element {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [restaurantId, setRestaurantId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [partySize, setPartySize] = useState("2");
  const [reservationTime, setReservationTime] = useState("");
  const [tableId, setTableId] = useState("");
  const [notes, setNotes] = useState("");

  const loadData = useCallback(async (selectedRestaurantId = ""): Promise<void> => {
    setLoading(true);
    setError("");
    try {
      const [reservationData, tableData] = await Promise.all([
        apiFetch<Reservation[]>(`/reservations${selectedRestaurantId ? `?branchId=` : ""}`),
        selectedRestaurantId ? apiFetch<Table[]>(`/tables?restaurantId=${selectedRestaurantId}`) : Promise.resolve([])
      ]);
      setReservations(reservationData);
      setTables(tableData);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load reservations";
      setError(message);
      if (message.toLowerCase().includes("unauthorized")) clearAuthTokens();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const restaurantData = await apiFetch<Restaurant[]>("/restaurants");
        setRestaurants(restaurantData);
        const storedId = window.localStorage.getItem("selectedRestaurantId");
        const selected = restaurantData.find((restaurant) => restaurant.id === storedId)?.id ?? restaurantData[0]?.id ?? "";
        setRestaurantId(selected);
        if (selected) {
          window.localStorage.setItem("selectedRestaurantId", selected);
          await loadData(selected);
        } else {
          setLoading(false);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load restaurants");
        setLoading(false);
      }
    })();
  }, [loadData]);

  const filteredReservations = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return reservations.filter((reservation) => {
      const matchesSearch =
        !term ||
        reservation.customerName.toLowerCase().includes(term) ||
        reservation.customerEmail?.toLowerCase().includes(term) ||
        reservation.id.toLowerCase().includes(term);
      const matchesStatus = !statusFilter || reservation.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [reservations, searchTerm, statusFilter]);

  async function createReservation(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!restaurantId || !customerName || !reservationTime) {
      setError("Restaurant, guest name, and reservation time are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiFetch("/reservations", {
        method: "POST",
        body: JSON.stringify({
          restaurantId,
          tableId: tableId || undefined,
          customerName,
          customerEmail: customerEmail || undefined,
          customerPhone: customerPhone || undefined,
          partySize: Number(partySize),
          reservationTime: new Date(reservationTime).toISOString(),
          durationMinutes: 90,
          status: "PENDING",
          notes: notes || undefined
        })
      });
      setShowCreate(false);
      setCustomerName("");
      setCustomerEmail("");
      setCustomerPhone("");
      setPartySize("2");
      setReservationTime("");
      setTableId("");
      setNotes("");
      await loadData(restaurantId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create reservation");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: string, status: Reservation["status"]): Promise<void> {
    try {
      await apiFetch(`/reservations/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      await loadData(restaurantId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update reservation");
    }
  }

  function formatDate(value: string): string {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(value));
  }

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH", "KITCHEN", "DRIVER"]}>
      <ModernHeader title="Reservations" showBackButton={true} />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
            <div>
              <h1 style={{ margin: 0 }}>Reservations</h1>
              <p style={{ color: "#64748b", marginBottom: 0 }}>Manage live bookings and guest status</p>
            </div>
            <button type="button" onClick={() => setShowCreate(true)} style={{ border: 0, borderRadius: 8, background: "#ea580c", color: "white", padding: "0.75rem 1rem", cursor: "pointer", fontWeight: 700 }}>
              + New reservation
            </button>
          </div>

          <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem", flexWrap: "wrap" }}>
            <select value={restaurantId} onChange={(event) => { setRestaurantId(event.target.value); window.localStorage.setItem("selectedRestaurantId", event.target.value); void loadData(event.target.value); }} style={{ padding: "0.7rem", borderRadius: 8, border: "1px solid #cbd5e1", minWidth: 220 }}>
              {restaurants.map((restaurant) => <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>)}
            </select>
            <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search guest or reservation" style={{ flex: 1, minWidth: 220, padding: "0.7rem", borderRadius: 8, border: "1px solid #cbd5e1" }} />
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} style={{ padding: "0.7rem", borderRadius: 8, border: "1px solid #cbd5e1" }}>
              <option value="">All statuses</option>
              {["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"].map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}
            </select>
          </div>

          {error ? <div style={{ background: "#fee2e2", color: "#991b1b", borderRadius: 8, padding: "0.75rem 1rem", marginBottom: "1rem" }}>{error}</div> : null}

          {loading ? (
            <div style={{ background: "white", padding: "3rem", borderRadius: 12, textAlign: "center" }}>Loading reservations…</div>
          ) : filteredReservations.length === 0 ? (
            <div style={{ background: "white", padding: "3rem", borderRadius: 12, textAlign: "center", color: "#64748b" }}>No reservations found.</div>
          ) : (
            <div style={{ background: "white", borderRadius: 12, border: "1px solid #e2e8f0", overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr>{["Guest", "Party", "Date & time", "Table", "Status", "Actions"].map((heading) => <th key={heading} style={{ textAlign: "left", padding: "1rem", background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>{heading}</th>)}</tr></thead>
                <tbody>
                  {filteredReservations.map((reservation) => (
                    <tr key={reservation.id}>
                      <td style={{ padding: "1rem", borderBottom: "1px solid #edf2f7" }}><strong>{reservation.customerName}</strong><div style={{ color: "#64748b", fontSize: 13 }}>{reservation.customerEmail ?? reservation.customerPhone ?? "-"}</div></td>
                      <td style={{ padding: "1rem", borderBottom: "1px solid #edf2f7" }}>{reservation.partySize}</td>
                      <td style={{ padding: "1rem", borderBottom: "1px solid #edf2f7" }}>{formatDate(reservation.reservationDate)}</td>
                      <td style={{ padding: "1rem", borderBottom: "1px solid #edf2f7" }}>{reservation.table?.name ?? reservation.table?.tableNumber ?? "-"}</td>
                      <td style={{ padding: "1rem", borderBottom: "1px solid #edf2f7" }}>{reservation.status.replace("_", " ")}</td>
                      <td style={{ padding: "1rem", borderBottom: "1px solid #edf2f7" }}>
                        {reservation.status === "PENDING" ? <button type="button" onClick={() => void updateStatus(reservation.id, "CONFIRMED")} style={{ marginRight: 8 }}>Confirm</button> : null}
                        {reservation.status !== "CANCELLED" && reservation.status !== "COMPLETED" ? <button type="button" onClick={() => void updateStatus(reservation.id, "CANCELLED")}>Cancel</button> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {showCreate ? (
            <div role="dialog" aria-modal="true" style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
              <form onSubmit={(event) => void createReservation(event)} style={{ background: "white", width: "min(520px, calc(100vw - 2rem))", borderRadius: 12, padding: "1.5rem", display: "grid", gap: "0.75rem" }}>
                <h2 style={{ margin: 0 }}>New reservation</h2>
                <input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Guest name" style={{ padding: "0.75rem", borderRadius: 8, border: "1px solid #cbd5e1" }} />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                  <input value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} type="email" placeholder="Email" style={{ padding: "0.75rem", borderRadius: 8, border: "1px solid #cbd5e1" }} />
                  <input value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="Phone" style={{ padding: "0.75rem", borderRadius: 8, border: "1px solid #cbd5e1" }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                  <input required value={partySize} onChange={(event) => setPartySize(event.target.value)} type="number" min="1" placeholder="Party size" style={{ padding: "0.75rem", borderRadius: 8, border: "1px solid #cbd5e1" }} />
                  <input required value={reservationTime} onChange={(event) => setReservationTime(event.target.value)} type="datetime-local" style={{ padding: "0.75rem", borderRadius: 8, border: "1px solid #cbd5e1" }} />
                </div>
                <select value={tableId} onChange={(event) => setTableId(event.target.value)} style={{ padding: "0.75rem", borderRadius: 8, border: "1px solid #cbd5e1" }}>
                  <option value="">Assign table later</option>
                  {tables.map((table) => <option key={table.id} value={table.id}>{table.name ?? table.tableNumber} ({table.capacity} seats)</option>)}
                </select>
                <textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Notes" rows={3} style={{ padding: "0.75rem", borderRadius: 8, border: "1px solid #cbd5e1", resize: "vertical" }} />
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                  <button type="button" onClick={() => setShowCreate(false)} disabled={saving}>Cancel</button>
                  <button type="submit" disabled={saving}>{saving ? "Saving…" : "Create reservation"}</button>
                </div>
              </form>
            </div>
          ) : null}
        </div>
      </div>
    </AuthGuard>
  );
}
