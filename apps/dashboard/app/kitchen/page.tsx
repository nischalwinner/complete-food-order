"use client";

import { useEffect, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch, getAccessToken } from "../lib/api";

type MenuItem = {
  id: string;
  name: string;
  price: number;
  description?: string | null;
};

type KitchenOrder = {
  id: string;
  table: string;
  status: "NEW" | "PREPARING" | "READY" | "COMPLETE";
  elapsedMinutes: number;
  items: MenuItem[];
  notes?: string;
};

const demoKitchenOrders: KitchenOrder[] = [
  {
    id: "K-104",
    table: "T2",
    status: "PREPARING",
    elapsedMinutes: 7,
    items: [{ id: "1", name: "Margherita Pizza", price: 12.5 }, { id: "2", name: "Caesar Salad", price: 9.5 }],
    notes: "No onions"
  },
  {
    id: "K-105",
    table: "T4",
    status: "NEW",
    elapsedMinutes: 2,
    items: [{ id: "3", name: "Prawn Linguine", price: 15.0 }],
    notes: "Extra basil"
  },
  {
    id: "K-106",
    table: "T1",
    status: "READY",
    elapsedMinutes: 12,
    items: [{ id: "4", name: "Beef Burger", price: 14.5 }],
    notes: "Add pickles"
  }
];

export default function KitchenPage(): JSX.Element {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setError("Sign in to access the kitchen display.");
      setLoading(false);
      return;
    }

    void apiFetch<MenuItem[]>(`/menu/items/${window.localStorage.getItem("selectedRestaurantId") ?? "demo-restaurant"}`)
      .then(() => {
        setOrders(demoKitchenOrders);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to load kitchen queue.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  function updateStatus(id: string, status: KitchenOrder["status"]): void {
    setOrders((current) =>
      current.map((order) => (order.id === id ? { ...order, status } : order))
    );
  }

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "KITCHEN", "FOH"]}>
      <AppShell title="Kitchen Display" description="Fast, high-contrast food preparation queue for service.">
        {loading ? (
          <div className="loading-shell">Loading kitchen queue…</div>
        ) : error ? (
          <div className="error-shell">{error}</div>
        ) : (
          <div className="kitchen-grid">
            {orders.map((order) => {
              const timerTone = order.elapsedMinutes > 12 ? "critical" : order.elapsedMinutes > 8 ? "warning" : "normal";
              return (
                <article key={order.id} className={`kitchen-card ${timerTone}`}>
                  <div className="kitchen-header">
                    <div>
                      <span className="kitchen-table">Table {order.table}</span>
                      <h3>{order.id}</h3>
                    </div>
                    <span className={`status-chip status-${order.status.toLowerCase()}`}>{order.status}</span>
                  </div>

                  <div className={`timer-badge timer-${timerTone}`}>
                    {timerTone === "critical" ? "URGENT" : timerTone === "warning" ? "WAITING" : "NORMAL"} • {order.elapsedMinutes}m
                  </div>

                  <ul className="kitchen-items">
                    {order.items.map((item) => (
                      <li key={item.id}>{item.name}</li>
                    ))}
                  </ul>

                  {order.notes ? <p className="kitchen-note">Note: {order.notes}</p> : null}

                  <div className="kitchen-actions">
                    <button type="button" className="ui-button ui-button-secondary" onClick={() => updateStatus(order.id, "NEW")}>Start</button>
                    <button type="button" className="ui-button ui-button-primary" onClick={() => updateStatus(order.id, "READY")}>Ready</button>
                    <button type="button" className="ui-button ui-button-success" onClick={() => updateStatus(order.id, "COMPLETE")}>Complete</button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </AppShell>
    </AuthGuard>
  );
}
