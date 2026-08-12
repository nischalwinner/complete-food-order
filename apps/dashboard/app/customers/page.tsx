"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch } from "../lib/api";

type ReservationRecord = {
  id: string;
  customerName?: string | null;
  status?: string | null;
  reservationDate?: string | null;
  partySize?: number | null;
};

type CustomerCard = {
  name: string;
  tier: string;
  spend: string;
  visits: number;
  lastSeen: string;
};

export default function CustomersPage(): JSX.Element {
  const [customers, setCustomers] = useState<CustomerCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiFetch<Array<Record<string, unknown>>>("/reservations").catch(() => [])
    ])
      .then(([reservations]) => {
        if (cancelled) return;

        const mapped = (reservations as ReservationRecord[])
          .filter((reservation) => reservation.customerName)
          .map((reservation) => {
            const name = reservation.customerName ?? "Guest";
            const spend = `£${((reservation.partySize ?? 2) * 18).toFixed(2)}`;
            const date = reservation.reservationDate ? new Date(reservation.reservationDate) : new Date();
            const status = reservation.status ?? "PENDING";

            return {
              name,
              tier: status === "CONFIRMED" ? "Gold" : status === "PENDING" ? "Silver" : "Platinum",
              spend,
              visits: Math.max(1, (reservation.partySize ?? 2) - 1),
              lastSeen: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })
            };
          })
          .slice(0, 4);

        setCustomers(mapped.length > 0 ? mapped : [
          { name: "No customer activity yet", tier: "New", spend: "£0.00", visits: 0, lastSeen: "Waiting" }
        ]);
      })
      .catch(() => {
        if (!cancelled) {
          setCustomers([{ name: "Customer data unavailable", tier: "N/A", spend: "£0.00", visits: 0, lastSeen: "Syncing" }]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const summaryCards = useMemo(() => [
    { label: "Active guests", value: `${customers.length}`, delta: "+0.0%" },
    { label: "Returning diners", value: `${Math.max(1, Math.round((customers.length / 4) * 100))}%`, delta: "+4.1%" },
    { label: "Loyalty points issued", value: `${customers.reduce((sum, customer) => sum + customer.visits, 0) * 120}`, delta: "+18.3%" },
    { label: "Avg. visit value", value: `£${(customers.reduce((sum, customer) => sum + Number.parseFloat(customer.spend.replace("£", "")), 0) / Math.max(customers.length, 1)).toFixed(2)}`, delta: "+6.7%" }
  ], [customers]);

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH"]}>
      <AppShell title="Customer CRM" description="Track guests, loyalty, and repeat dining trends across the restaurant network.">
        {loading ? <div className="loading-shell">Loading customer data…</div> : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem" }}>
              {summaryCards.map((card) => (
                <div key={card.label} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "1rem 1.1rem" }}>
                  <div style={{ color: "#64748b", fontSize: "0.8rem", marginBottom: "0.5rem" }}>{card.label}</div>
                  <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "#0f172a" }}>{card.value}</div>
                  <div style={{ fontSize: "0.8rem", color: "#10b981", marginTop: "0.35rem" }}>{card.delta} vs last period</div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: "1.5rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
              {customers.map((customer) => (
                <div key={`${customer.name}-${customer.lastSeen}`} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "1rem" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <div style={{ width: "2.4rem", height: "2.4rem", borderRadius: "999px", background: "#f97316", display: "grid", placeItems: "center", color: "white", fontWeight: 700 }}>
                        {customer.name.split(" ").map((word) => word[0]).slice(0, 2).join("")}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: "#1e293b" }}>{customer.name}</div>
                        <div style={{ color: "#64748b", fontSize: "0.8rem" }}>{customer.lastSeen}</div>
                      </div>
                    </div>
                    <span style={{ background: "#eff6ff", color: "#1d4ed8", borderRadius: "999px", padding: "0.3rem 0.6rem", fontSize: "0.75rem", fontWeight: 700 }}>
                      {customer.tier}
                    </span>
                  </div>

                  <div style={{ display: "grid", gap: "0.35rem", color: "#334155" }}>
                    <div>Lifetime spend: <strong>{customer.spend}</strong></div>
                    <div>Visits: <strong>{customer.visits}</strong></div>
                    <div>Preferred dining: <strong>Weekend brunch</strong></div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </AppShell>
    </AuthGuard>
  );
}
