"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch, getAccessToken } from "../lib/api";

type MenuItem = {
  id: string;
  name: string;
  price: number;
  description?: string | null;
  categoryId?: string | null;
  slug?: string;
  isActive?: boolean;
};

type OrderLine = {
  id: string;
  itemId: string;
  name: string;
  price: number;
  qty: number;
};

type PosTable = {
  id: string;
  tableNumber: string;
  name?: string | null;
  capacity: number;
  status: string;
};

export default function PosPage(): JSX.Element {
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [order, setOrder] = useState<OrderLine[]>([]);
  const [tables, setTables] = useState<PosTable[]>([]);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    const selectedRestaurantId = window.localStorage.getItem("selectedRestaurantId");

    if (!token) {
      setError("Sign in to use the live POS.");
      setLoading(false);
      return;
    }

    if (!selectedRestaurantId) {
      setError("Choose a restaurant first to load the live menu.");
      setLoading(false);
      return;
    }

    setRestaurantId(selectedRestaurantId);

    void Promise.all([
      apiFetch<MenuItem[]>(`/menu/items/${selectedRestaurantId}`),
      apiFetch<PosTable[]>(`/tables?restaurantId=${selectedRestaurantId}`)
    ])
      .then(([items, liveTables]) => {
        setMenuItems(Array.isArray(items) ? items : []);
        setTables(Array.isArray(liveTables) ? liveTables : []);
        setSelectedTableId(liveTables[0]?.id ?? null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to load POS data.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(menuItems.map((item) => item.categoryId).filter(Boolean))) as string[];
    return ["all", ...unique];
  }, [menuItems]);

  const filteredItems = selectedCategory === "all"
    ? menuItems
    : menuItems.filter((item) => item.categoryId === selectedCategory);

  function addItem(item: MenuItem): void {
    setOrder((current) => {
      const existing = current.find((line) => line.itemId === item.id);

      if (existing) {
        return current.map((line) =>
          line.itemId === item.id ? { ...line, qty: line.qty + 1 } : line
        );
      }

      return [
        ...current,
        { id: `${item.id}-${Date.now()}`, itemId: item.id, name: item.name, price: item.price, qty: 1 }
      ];
    });
  }

  function updateQty(itemId: string, delta: number): void {
    setOrder((current) =>
      current
        .map((line) =>
          line.itemId === itemId ? { ...line, qty: Math.max(0, line.qty + delta) } : line
        )
        .filter((line) => line.qty > 0)
    );
  }

  async function sendToKitchen(): Promise<void> {
    if (!selectedTableId || order.length === 0) {
      setError("Select a table and add at least one item before sending.");
      return;
    }
    try {
      await apiFetch(`/tables/${selectedTableId}/status`, {
        method: "PUT",
        body: JSON.stringify({ status: "OCCUPIED" })
      });
      setTables((current) => current.map((table) =>
        table.id === selectedTableId ? { ...table, status: "OCCUPIED" } : table
      ));
      setOrder([]);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send the order.");
    }
  }

  const subtotal = order.reduce((sum, item) => sum + item.price * item.qty, 0);
  const serviceFee = subtotal * 0.1;
  const total = subtotal + serviceFee;

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH", "KITCHEN", "DRIVER"]}>
      <AppShell title="Point of Sale" description="Fast order entry for the active store front.">
        <div className="pos-layout">
          <aside className="pos-sidebar">
            <div className="pos-panel-header">
              <h3>Tables</h3>
              <span>{tables.length} active</span>
            </div>

            <div className="table-list">
              {tables.map((table) => (
                <button
                  key={table.id}
                  type="button"
                  onClick={() => setSelectedTableId(table.id)}
                  className={`table-chip table-${table.status.toLowerCase().replace(/\s+/g, "-")} ${selectedTableId === table.id ? "active" : ""}`}
                >
                  <span className="table-number">{table.name ?? table.tableNumber}</span>
                  <span className="table-meta">{table.capacity} seats</span>
                  <small>{table.status.replace("_", " ")}</small>
                </button>
              ))}
              {tables.length === 0 ? <div className="empty-order-state">No tables configured.</div> : null}
            </div>
          </aside>

          <section className="pos-order-panel">
            <div className="pos-panel-header">
              <h3>Current order</h3>
              <span>{tables.find((table) => table.id === selectedTableId)?.name ?? tables.find((table) => table.id === selectedTableId)?.tableNumber ?? "No table"}</span>
            </div>

            <div className="order-lines">
              {order.length === 0 ? (
                <div className="empty-order-state">No items yet. Add from the menu on the right.</div>
              ) : (
                order.map((line) => (
                  <div key={line.id} className="order-line">
                    <div>
                      <strong>{line.name}</strong>
                      <small>{line.price.toFixed(2)} each</small>
                    </div>
                    <div className="order-line-actions">
                      <button type="button" onClick={() => updateQty(line.itemId, -1)} aria-label={`Decrease ${line.name}`}>-</button>
                      <span>{line.qty}</span>
                      <button type="button" onClick={() => updateQty(line.itemId, 1)} aria-label={`Increase ${line.name}`}>+</button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="order-summary">
              <div><span>Subtotal</span><strong>£{subtotal.toFixed(2)}</strong></div>
              <div><span>Service</span><strong>£{serviceFee.toFixed(2)}</strong></div>
              <div className="total-row"><span>Total</span><strong>£{total.toFixed(2)}</strong></div>
            </div>

            <div className="order-actions">
              <button type="button" className="ui-button ui-button-secondary" disabled>Hold</button>
              <button type="button" className="ui-button ui-button-secondary" disabled>Split</button>
              <button type="button" className="ui-button ui-button-primary" onClick={() => void sendToKitchen()} disabled={order.length === 0}>Send to kitchen</button>
            </div>
          </section>

          <section className="pos-menu-panel">
            <div className="pos-panel-header">
              <h3>Menu</h3>
              {restaurantId ? <span>{restaurantId}</span> : null}
            </div>

            {loading ? (
              <div className="loading-shell">Loading menu…</div>
            ) : error ? (
              <div className="error-shell">{error}</div>
            ) : (
              <>
                <div className="category-tabs" role="tablist" aria-label="Menu categories">
                  {categories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      className={selectedCategory === category ? "category-tab active" : "category-tab"}
                      onClick={() => setSelectedCategory(category)}
                    >
                      {category === "all" ? "All" : category}
                    </button>
                  ))}
                </div>

                <div className="menu-grid">
                  {filteredItems.length === 0 ? (
                    <div className="empty-order-state">No menu items available for this category.</div>
                  ) : (
                    filteredItems.map((item) => (
                      <button key={item.id} type="button" className="menu-item-card" onClick={() => addItem(item)}>
                        <div className="menu-item-image">{item.name.slice(0, 2).toUpperCase()}</div>
                        <div className="menu-item-info">
                          <strong>{item.name}</strong>
                          <small>{item.description ?? "Freshly prepared"}</small>
                        </div>
                        <span className="item-price">£{item.price.toFixed(2)}</span>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </AppShell>
    </AuthGuard>
  );
}
