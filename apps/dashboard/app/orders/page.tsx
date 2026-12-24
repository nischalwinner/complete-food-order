"use client";
import { useState } from "react";

interface Order {
  id: string;
  orderNum: string;
  table: string;
  guest: string;
  total: string;
  status: "preparing" | "ready" | "served" | "paid" | "cancelled";
  items: number;
  time: string;
  date: string;
}

const demoOrders: Order[] = [
  {
    id: "1",
    orderNum: "#1048",
    table: "T2",
    guest: "Maya Brooks",
    total: "£62.40",
    status: "ready",
    items: 4,
    time: "12:40 PM",
    date: "May 30, 2024"
  },
  {
    id: "2",
    orderNum: "#1049",
    table: "T5",
    guest: "Owen Close",
    total: "£81.20",
    status: "preparing",
    items: 6,
    time: "12:43 PM",
    date: "May 30, 2024"
  },
  {
    id: "3",
    orderNum: "#1050",
    table: "T1",
    guest: "Elena Smith",
    total: "£45.90",
    status: "paid",
    items: 3,
    time: "12:48 PM",
    date: "May 30, 2024"
  },
  {
    id: "4",
    orderNum: "#1051",
    table: "T6",
    guest: "Noah Reed",
    total: "£134.60",
    status: "served",
    items: 8,
    time: "12:50 PM",
    date: "May 30, 2024"
  },
  {
    id: "5",
    orderNum: "#1052",
    table: "T3",
    guest: "Sarah Johnson",
    total: "£92.15",
    status: "preparing",
    items: 5,
    time: "1:05 PM",
    date: "May 30, 2024"
  },
  {
    id: "6",
    orderNum: "#1053",
    table: "T4",
    guest: "James Wilson",
    total: "£156.80",
    status: "ready",
    items: 7,
    time: "1:12 PM",
    date: "May 30, 2024"
  }
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>(demoOrders);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.orderNum.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.guest.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.table.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter = !filterStatus || order.status === filterStatus;

    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: orders.length,
    preparing: orders.filter((o) => o.status === "preparing").length,
    ready: orders.filter((o) => o.status === "ready").length,
    revenue: orders
      .filter((o) => o.status === "paid" || o.status === "served")
      .reduce((sum, o) => {
        const amount = parseFloat(o.total.replace("£", ""));
        return sum + amount;
      }, 0)
      .toFixed(2)
  };

  const statusColors: Record<Order["status"], { bg: string; text: string; icon: string }> = {
    preparing: { bg: "#fef3c7", text: "#92400e", icon: "🔥" },
    ready: { bg: "#dcfce7", text: "#166534", icon: "✓" },
    served: { bg: "#dbeafe", text: "#1e40af", icon: "✓" },
    paid: { bg: "#dcfce7", text: "#166534", icon: "✓" },
    cancelled: { bg: "#fee2e2", text: "#991b1b", icon: "✕" }
  };

  return (
    <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
      <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
        {/* Page Header */}
        <div style={{ marginBottom: "2rem" }}>
          <h1 style={{ margin: 0, fontSize: "2rem", fontWeight: 700, color: "#0f172a" }}>
            📋 Orders
          </h1>
          <p style={{ margin: "0.5rem 0 0 0", color: "#64748b", fontSize: "1rem" }}>
            Manage all restaurant orders and track fulfillment status
          </p>
        </div>

        {/* Stats Row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
          {[
            { icon: "📋", label: "Total Orders", value: stats.total, color: "orange" },
            { icon: "⏳", label: "Preparing", value: stats.preparing, color: "amber" },
            { icon: "✓", label: "Ready", value: stats.ready, color: "green" },
            { icon: "💷", label: "Revenue Today", value: `£${stats.revenue}`, color: "purple" }
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: "white",
                borderRadius: "0.875rem",
                border: "1px solid #e2e8f0",
                padding: "1.5rem",
                transition: "all 0.2s"
              }}
            >
              <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>{stat.icon}</div>
              <div style={{ color: "#64748b", fontSize: "0.85rem", marginBottom: "0.5rem" }}>
                {stat.label}
              </div>
              <div style={{ fontSize: "1.875rem", fontWeight: 700, color: "#0f172a" }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Search and Filters */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "1rem", marginBottom: "1.5rem", alignItems: "start" }}>
          <div style={{ position: "relative" }}>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by order #, guest, or table..."
              style={{
                width: "100%",
                padding: "0.75rem 1rem 0.75rem 2.5rem",
                border: "1px solid #e2e8f0",
                borderRadius: "0.5rem",
                fontSize: "0.9rem",
                background: "white",
                transition: "all 0.2s",
                boxSizing: "border-box"
              }}
            />
            <span style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", fontSize: "1rem", color: "#94a3b8", pointerEvents: "none" }}>
              🔍
            </span>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              background: "#f97316",
              color: "white",
              border: "none",
              padding: "0.75rem 1.5rem",
              borderRadius: "0.5rem",
              fontSize: "0.9rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.2s"
            }}
          >
            + New Order
          </button>
        </div>

        {/* Filter Badges */}
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
          {[
            { label: "All", value: null },
            { label: "Preparing", value: "preparing" },
            { label: "Ready", value: "ready" },
            { label: "Served", value: "served" },
            { label: "Paid", value: "paid" }
          ].map((filter) => (
            <button
              key={filter.label}
              onClick={() => setFilterStatus(filterStatus === filter.value ? null : filter.value)}
              style={{
                background: filterStatus === filter.value ? "#f97316" : "#f1f5f9",
                color: filterStatus === filter.value ? "white" : "#334155",
                border: "1px solid " + (filterStatus === filter.value ? "#f97316" : "#e2e8f0"),
                padding: "0.5rem 1rem",
                borderRadius: "0.375rem",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.2s"
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Orders Table */}
        {filteredOrders.length > 0 ? (
          <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                <tr>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Order #
                  </th>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Table
                  </th>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Guest
                  </th>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Items
                  </th>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Total
                  </th>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Status
                  </th>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Time
                  </th>
                  <th style={{ textAlign: "center", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order, idx) => {
                  const statusInfo = statusColors[order.status];
                  return (
                    <tr
                      key={order.id}
                      style={{
                        borderTop: "1px solid #e2e8f0",
                        background: idx % 2 === 0 ? "#f8fafc" : "white",
                        transition: "all 0.2s ease"
                      }}
                    >
                      <td style={{ padding: "1rem", color: "#1e293b", fontWeight: 700, fontSize: "0.9rem" }}>
                        {order.orderNum}
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        <span style={{ background: "#f3e8ff", color: "#7c3aed", padding: "0.25rem 0.75rem", borderRadius: "0.375rem", fontWeight: 600 }}>
                          {order.table}
                        </span>
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        {order.guest}
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        <span style={{ background: "#fef3c7", color: "#92400e", padding: "0.25rem 0.75rem", borderRadius: "0.375rem", fontWeight: 600 }}>
                          {order.items} items
                        </span>
                      </td>
                      <td style={{ padding: "1rem", color: "#1e293b", fontWeight: 700, fontSize: "0.9rem" }}>
                        {order.total}
                      </td>
                      <td style={{ padding: "1rem" }}>
                        <span
                          style={{
                            background: statusInfo.bg,
                            color: statusInfo.text,
                            padding: "0.25rem 0.75rem",
                            borderRadius: "0.375rem",
                            fontSize: "0.75rem",
                            fontWeight: 600
                          }}
                        >
                          {statusInfo.icon} {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </td>
                      <td style={{ padding: "1rem", color: "#64748b", fontSize: "0.9rem" }}>
                        {order.time}
                      </td>
                      <td style={{ padding: "1rem", textAlign: "center" }}>
                        <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center" }}>
                          <button
                            style={{
                              background: "#f97316",
                              color: "white",
                              border: "none",
                              padding: "0.4rem 0.8rem",
                              borderRadius: "0.375rem",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              transition: "all 0.2s"
                            }}
                            onClick={() => {
                              setOrders(
                                orders.map((o) =>
                                  o.id === order.id ? { ...o, status: "ready" as const } : o
                                )
                              );
                            }}
                          >
                            ✓
                          </button>
                          <button
                            style={{
                              background: "#ef4444",
                              color: "white",
                              border: "none",
                              padding: "0.4rem 0.8rem",
                              borderRadius: "0.375rem",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              transition: "all 0.2s"
                            }}
                            onClick={() => {
                              setOrders(
                                orders.map((o) =>
                                  o.id === order.id ? { ...o, status: "cancelled" as const } : o
                                )
                              );
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "3rem", background: "white", borderRadius: "0.875rem", border: "2px dashed #e2e8f0" }}>
            <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📭</div>
            <h3 style={{ fontSize: "1.125rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.5rem" }}>
              No orders found
            </h3>
            <p style={{ color: "#64748b", marginBottom: "1.5rem" }}>
              {searchTerm ? "Try adjusting your search terms" : "Create your first order to get started"}
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              style={{
                background: "#f97316",
                color: "white",
                border: "none",
                padding: "0.75rem 1.5rem",
                borderRadius: "0.5rem",
                fontSize: "0.9rem",
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              Create Order
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
