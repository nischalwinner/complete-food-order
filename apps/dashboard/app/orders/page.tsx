"use client";

import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";

const orders = [
  { id: "#1048", table: "T2", guest: "Maya Brooks", total: "£62.40", status: "Ready", time: "12:40" },
  { id: "#1049", table: "T5", guest: "Owen Close", total: "£81.20", status: "Preparing", time: "12:43" },
  { id: "#1050", table: "T1", guest: "Elena Smith", total: "£45.90", status: "Paid", time: "12:48" },
  { id: "#1051", table: "T6", guest: "Noah Reed", total: "£134.60", status: "In Progress", time: "12:50" }
];

const statusColors: Record<string, string> = {
  Ready: "#10b981",
  Preparing: "#f97316",
  Paid: "#3b82f6",
  "In Progress": "#f59e0b"
};

export default function OrdersPage(): JSX.Element {
  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH", "KITCHEN"]}>
      <AppShell title="Orders" description="Monitor live orders, fulfillment status, and revenue flow across the restaurant.">
        <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "12px", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: "#f8fafc" }}>
              <tr>
                <th style={{ textAlign: "left", padding: "0.9rem 1rem", color: "#334155" }}>Order</th>
                <th style={{ textAlign: "left", padding: "0.9rem 1rem", color: "#334155" }}>Table</th>
                <th style={{ textAlign: "left", padding: "0.9rem 1rem", color: "#334155" }}>Guest</th>
                <th style={{ textAlign: "left", padding: "0.9rem 1rem", color: "#334155" }}>Total</th>
                <th style={{ textAlign: "left", padding: "0.9rem 1rem", color: "#334155" }}>Status</th>
                <th style={{ textAlign: "left", padding: "0.9rem 1rem", color: "#334155" }}>Time</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.9rem 1rem", color: "#1e293b", fontWeight: 700 }}>{order.id}</td>
                  <td style={{ padding: "0.9rem 1rem", color: "#334155" }}>{order.table}</td>
                  <td style={{ padding: "0.9rem 1rem", color: "#334155" }}>{order.guest}</td>
                  <td style={{ padding: "0.9rem 1rem", color: "#334155" }}>{order.total}</td>
                  <td style={{ padding: "0.9rem 1rem" }}>
                    <span style={{ background: `${statusColors[order.status]}20`, color: statusColors[order.status], borderRadius: "999px", padding: "0.3rem 0.6rem", fontSize: "0.75rem", fontWeight: 700 }}>
                      {order.status}
                    </span>
                  </td>
                  <td style={{ padding: "0.9rem 1rem", color: "#64748b" }}>{order.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AppShell>
    </AuthGuard>
  );
}
