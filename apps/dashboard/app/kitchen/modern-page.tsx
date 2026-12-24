"use client";
import { useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton, StatCard } from "../components/modern-ui";

interface KitchenOrder {
  id: string;
  orderNum: string;
  table: string;
  items: string;
  status: "pending" | "preparing" | "ready";
  prepTime: string;
  createdAt: string;
}

const demoKitchenOrders: KitchenOrder[] = [
  {
    id: "1",
    orderNum: "#1048",
    table: "T2",
    items: "2x Grilled Salmon, 1x Caesar Salad, 1x Steak",
    status: "ready",
    prepTime: "12 min",
    createdAt: "12:40 PM"
  },
  {
    id: "2",
    orderNum: "#1049",
    table: "T5",
    items: "3x Pasta Carbonara, 2x Risotto, 1x Soup",
    status: "preparing",
    prepTime: "8 min",
    createdAt: "12:43 PM"
  },
  {
    id: "3",
    orderNum: "#1050",
    table: "T1",
    items: "2x Burger, 1x Fries, 1x Coleslaw",
    status: "pending",
    prepTime: "5 min",
    createdAt: "12:48 PM"
  },
  {
    id: "4",
    orderNum: "#1051",
    table: "T6",
    items: "4x Pad Thai, 2x Spring Rolls, 1x Dessert",
    status: "preparing",
    prepTime: "15 min",
    createdAt: "12:50 PM"
  },
  {
    id: "5",
    orderNum: "#1052",
    table: "T3",
    items: "2x Fish Tacos, 1x Grilled Chicken, 1x Guacamole",
    status: "preparing",
    prepTime: "10 min",
    createdAt: "1:05 PM"
  },
  {
    id: "6",
    orderNum: "#1053",
    table: "T4",
    items: "3x Steaks (Med-Rare), 2x Side Vegetables, 1x Sauce",
    status: "pending",
    prepTime: "2 min",
    createdAt: "1:12 PM"
  }
];

export default function KitchenPage() {
  const [orders, setOrders] = useState<KitchenOrder[]>(demoKitchenOrders);

  const stats = {
    pending: orders.filter((o) => o.status === "pending").length,
    preparing: orders.filter((o) => o.status === "preparing").length,
    ready: orders.filter((o) => o.status === "ready").length
  };

  const updateOrderStatus = (id: string, newStatus: KitchenOrder["status"]) => {
    setOrders(orders.map((o) => (o.id === id ? { ...o, status: newStatus } : o)));
  };

  const statusColors: Record<KitchenOrder["status"], { bg: string; border: string; text: string }> = {
    pending: { bg: "#fee2e2", border: "#fecaca", text: "#991b1b" },
    preparing: { bg: "#fef3c7", border: "#fde68a", text: "#92400e" },
    ready: { bg: "#dcfce7", border: "#bbf7d0", text: "#166534" }
  };

  return (
    <>
      <ModernHeader title="Kitchen" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <PageHeader title="Kitchen Orders" icon="👨‍🍳" />

          {/* Stats Row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem", marginBottom: "2rem" }}>
            <StatCard
              icon="⏳"
              label="Pending Orders"
              value={stats.pending}
              color="red"
              trend={stats.pending > 0 ? "up" : "neutral"}
              trendValue={`${stats.pending} awaiting`}
            />
            <StatCard
              icon="🔥"
              label="Preparing"
              value={stats.preparing}
              color="amber"
              trend={stats.preparing > 0 ? "up" : "neutral"}
              trendValue={`${stats.preparing} in progress`}
            />
            <StatCard
              icon="✓"
              label="Ready for Pickup"
              value={stats.ready}
              color="green"
              trend={stats.ready > 0 ? "up" : "neutral"}
              trendValue={`${stats.ready} ready`}
            />
          </div>

          {/* Kitchen Board - Kanban Style */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: "1.5rem" }}>
            {/* Pending Column */}
            <div style={{ background: "white", borderRadius: "0.875rem", border: `2px solid #fecaca`, overflow: "hidden" }}>
              <div style={{ background: "#fee2e2", padding: "1rem", borderBottom: "2px solid #fecaca" }}>
                <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#991b1b" }}>
                  ⏳ Pending ({stats.pending})
                </h2>
              </div>
              <div style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "1rem", minHeight: "400px" }}>
                {orders
                  .filter((o) => o.status === "pending")
                  .map((order) => (
                    <div
                      key={order.id}
                      style={{
                        background: statusColors.pending.bg,
                        border: `1px solid ${statusColors.pending.border}`,
                        borderRadius: "0.5rem",
                        padding: "1rem",
                        transition: "all 0.2s"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "0.75rem" }}>
                        <div>
                          <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.1rem", fontWeight: 700, color: "#991b1b" }}>
                            {order.orderNum}
                          </h3>
                          <p style={{ margin: 0, fontSize: "0.85rem", color: "#7c2d12" }}>
                            Table {order.table} • {order.createdAt}
                          </p>
                        </div>
                      </div>
                      <div style={{ background: "white", padding: "0.75rem", borderRadius: "0.375rem", marginBottom: "0.75rem", fontSize: "0.9rem", color: "#0f172a" }}>
                        {order.items}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                        <button
                          onClick={() => updateOrderStatus(order.id, "preparing")}
                          style={{
                            background: "#fbbf24",
                            color: "white",
                            border: "none",
                            padding: "0.5rem",
                            borderRadius: "0.375rem",
                            fontSize: "0.85rem",
                            fontWeight: 600,
                            cursor: "pointer"
                          }}
                        >
                          Start Cooking
                        </button>
                      </div>
                    </div>
                  ))}
                {stats.pending === 0 && (
                  <div style={{ textAlign: "center", color: "#64748b", paddingTop: "2rem" }}>
                    <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>✓</div>
                    <p>No pending orders</p>
                  </div>
                )}
              </div>
            </div>

            {/* Preparing Column */}
            <div style={{ background: "white", borderRadius: "0.875rem", border: `2px solid #fde68a`, overflow: "hidden" }}>
              <div style={{ background: "#fef3c7", padding: "1rem", borderBottom: "2px solid #fde68a" }}>
                <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#92400e" }}>
                  🔥 Preparing ({stats.preparing})
                </h2>
              </div>
              <div style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "1rem", minHeight: "400px" }}>
                {orders
                  .filter((o) => o.status === "preparing")
                  .map((order) => (
                    <div
                      key={order.id}
                      style={{
                        background: statusColors.preparing.bg,
                        border: `1px solid ${statusColors.preparing.border}`,
                        borderRadius: "0.5rem",
                        padding: "1rem",
                        transition: "all 0.2s"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "0.75rem" }}>
                        <div>
                          <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.1rem", fontWeight: 700, color: "#92400e" }}>
                            {order.orderNum}
                          </h3>
                          <p style={{ margin: 0, fontSize: "0.85rem", color: "#78350f" }}>
                            Table {order.table} • {order.prepTime} elapsed
                          </p>
                        </div>
                      </div>
                      <div style={{ background: "white", padding: "0.75rem", borderRadius: "0.375rem", marginBottom: "0.75rem", fontSize: "0.9rem", color: "#0f172a" }}>
                        {order.items}
                      </div>
                      <button
                        onClick={() => updateOrderStatus(order.id, "ready")}
                        style={{
                          width: "100%",
                          background: "#22c55e",
                          color: "white",
                          border: "none",
                          padding: "0.5rem",
                          borderRadius: "0.375rem",
                          fontSize: "0.85rem",
                          fontWeight: 600,
                          cursor: "pointer"
                        }}
                      >
                        Mark Ready
                      </button>
                    </div>
                  ))}
                {stats.preparing === 0 && (
                  <div style={{ textAlign: "center", color: "#64748b", paddingTop: "2rem" }}>
                    <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>👨‍🍳</div>
                    <p>No orders being prepared</p>
                  </div>
                )}
              </div>
            </div>

            {/* Ready Column */}
            <div style={{ background: "white", borderRadius: "0.875rem", border: `2px solid #bbf7d0`, overflow: "hidden" }}>
              <div style={{ background: "#dcfce7", padding: "1rem", borderBottom: "2px solid #bbf7d0" }}>
                <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#166534" }}>
                  ✓ Ready ({stats.ready})
                </h2>
              </div>
              <div style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "1rem", minHeight: "400px" }}>
                {orders
                  .filter((o) => o.status === "ready")
                  .map((order) => (
                    <div
                      key={order.id}
                      style={{
                        background: statusColors.ready.bg,
                        border: `1px solid ${statusColors.ready.border}`,
                        borderRadius: "0.5rem",
                        padding: "1rem",
                        transition: "all 0.2s"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "0.75rem" }}>
                        <div>
                          <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.1rem", fontWeight: 700, color: "#166534" }}>
                            {order.orderNum}
                          </h3>
                          <p style={{ margin: 0, fontSize: "0.85rem", color: "#15803d" }}>
                            Table {order.table} • {order.prepTime} total
                          </p>
                        </div>
                      </div>
                      <div style={{ background: "white", padding: "0.75rem", borderRadius: "0.375rem", marginBottom: "0.75rem", fontSize: "0.9rem", color: "#0f172a" }}>
                        {order.items}
                      </div>
                      <button
                        onClick={() => {
                          setOrders(orders.filter((o) => o.id !== order.id));
                        }}
                        style={{
                          width: "100%",
                          background: "#3b82f6",
                          color: "white",
                          border: "none",
                          padding: "0.5rem",
                          borderRadius: "0.375rem",
                          fontSize: "0.85rem",
                          fontWeight: 600,
                          cursor: "pointer"
                        }}
                      >
                        Pickup Complete
                      </button>
                    </div>
                  ))}
                {stats.ready === 0 && (
                  <div style={{ textAlign: "center", color: "#64748b", paddingTop: "2rem" }}>
                    <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📭</div>
                    <p>No orders ready</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
