"use client";

import { useEffect, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch } from "../lib/api";

type ReservationRow = {
  id: string;
  customerName?: string | null;
  status?: string | null;
  reservationDate?: string | null;
  branchId?: string | null;
};

const statusColors: Record<string, string> = {
  Ready: "#10b981",
  CONFIRMED: "#10b981",
  PENDING: "#f59e0b",
  "In review": "#3b82f6",
  "Needs action": "#ef4444",
  CANCELLED: "#ef4444"
};

export default function ReportsPage(): JSX.Element {
  const [reports, setReports] = useState<Array<{ name: string; owner: string; updated: string; status: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    apiFetch<Array<Record<string, unknown>>>("/reservations")
      .then((reservations) => {
        if (cancelled) return;

        const rows = (reservations as ReservationRow[]).slice(0, 6).map((reservation) => {
          const name = `Reservation: ${reservation.customerName ?? "Guest"}`;
          const owner = reservation.branchId ?? "No branch";
          const updated = reservation.reservationDate ? new Date(reservation.reservationDate).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Awaiting date";
          const status = reservation.status ?? "PENDING";

          return {
            name,
            owner,
            updated,
            status
          };
        });

        setReports(rows.length > 0 ? rows : [{ name: "No reservations yet", owner: "Operations", updated: "Waiting for data", status: "PENDING" }]);
      })
      .catch(() => {
        if (!cancelled) {
          setReports([{ name: "Unable to load reports", owner: "Operations", updated: "Sync failed", status: "PENDING" }]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER"]}>
      <AppShell title="Reports" description="Download operational summaries and quickly review the latest performance snapshots.">
        {loading ? <div className="loading-shell">Loading reports…</div> : (
          <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "12px", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#f8fafc" }}>
                <tr>
                  <th style={{ textAlign: "left", padding: "0.9rem 1rem", color: "#334155" }}>Name</th>
                  <th style={{ textAlign: "left", padding: "0.9rem 1rem", color: "#334155" }}>Owner</th>
                  <th style={{ textAlign: "left", padding: "0.9rem 1rem", color: "#334155" }}>Updated</th>
                  <th style={{ textAlign: "left", padding: "0.9rem 1rem", color: "#334155" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={`${report.name}-${report.updated}`} style={{ borderTop: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "0.9rem 1rem", color: "#1e293b", fontWeight: 700 }}>{report.name}</td>
                    <td style={{ padding: "0.9rem 1rem", color: "#334155" }}>{report.owner}</td>
                    <td style={{ padding: "0.9rem 1rem", color: "#64748b" }}>{report.updated}</td>
                    <td style={{ padding: "0.9rem 1rem" }}>
                      <span style={{ background: `${statusColors[report.status] ?? "#e2e8f0"}20`, color: statusColors[report.status] ?? "#334155", borderRadius: "999px", padding: "0.3rem 0.6rem", fontSize: "0.75rem", fontWeight: 700 }}>
                        {report.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AppShell>
    </AuthGuard>
  );
}
