"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Card, StatusBadge } from "@restaurant-platform/ui";
import { apiFetch, getAccessToken, getRoleFromToken, getRoleLandingPath } from "../lib/api";

type DashboardSummary = {
  restaurants: number;
  branches: number;
  staff: number;
  reservations: number;
  menuItems: number;
};

const initialSummary: DashboardSummary = {
  restaurants: 0,
  branches: 0,
  staff: 0,
  reservations: 0,
  menuItems: 0
};

export default function HomePage(): JSX.Element {
  const router = useRouter();
  const [summary, setSummary] = useState<DashboardSummary>(initialSummary);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAccessToken();
    const role = getRoleFromToken(token);
    if (token && role) {
      router.replace(getRoleLandingPath(role));
      return;
    }

    const selectedRestaurantId = typeof window !== "undefined" ? window.localStorage.getItem("selectedRestaurantId") : null;

    void Promise.all([
      apiFetch<Array<{ id: string }>>("/restaurants").catch(() => []),
      apiFetch<Array<{ id: string }>>("/branches").catch(() => []),
      apiFetch<Array<{ id: string }>>("/staff").catch(() => []),
      apiFetch<Array<{ id: string }>>("/reservations").catch(() => []),
      selectedRestaurantId ? apiFetch<Array<{ id: string }>>(`/menu/items/${selectedRestaurantId}`).catch(() => []) : Promise.resolve([])
    ])
      .then(([restaurants, branches, staff, reservations, menuItems]) => {
        setSummary({
          restaurants: restaurants.length,
          branches: branches.length,
          staff: staff.length,
          reservations: reservations.length,
          menuItems: menuItems.length
        });
      })
      .catch(() => {
        setSummary(initialSummary);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [router]);

  return (
    <main className="content-wrap" style={{ maxWidth: "1200px", margin: "0 auto" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Restaurant Platform Dashboard</h1>
          <p className="page-subtitle">Operational overview for restaurants, staff, service, and reservations.</p>
        </div>
        <div className="page-header-action">
          <Link href="/login" className="ui-button ui-button-primary">Sign in</Link>
        </div>
      </div>

      <div className="kpi-grid" style={{ marginBottom: "1.25rem" }}>
        <Card className="kpi-card">
          <div className="kpi-label"><span>Active restaurants</span><StatusBadge tone="success">Live</StatusBadge></div>
          <div className="kpi-value">{loading ? "…" : summary.restaurants}</div>
        </Card>
        <Card className="kpi-card">
          <div className="kpi-label"><span>Branches</span><StatusBadge tone="info">Live</StatusBadge></div>
          <div className="kpi-value">{loading ? "…" : summary.branches}</div>
        </Card>
        <Card className="kpi-card">
          <div className="kpi-label"><span>Staff</span><StatusBadge tone="warning">Live</StatusBadge></div>
          <div className="kpi-value">{loading ? "…" : summary.staff}</div>
        </Card>
        <Card className="kpi-card">
          <div className="kpi-label"><span>Reservations</span><StatusBadge tone="warning">Booked</StatusBadge></div>
          <div className="kpi-value">{loading ? "…" : summary.reservations}</div>
        </Card>
        <Card className="kpi-card">
          <div className="kpi-label"><span>Menu items</span><StatusBadge tone="success">Live</StatusBadge></div>
          <div className="kpi-value">{loading ? "…" : summary.menuItems}</div>
        </Card>
      </div>

      <Card tone="panel" style={{ padding: "1.5rem" }}>
        <div style={{ display: "grid", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <StatusBadge tone={loading ? "info" : "success"}>{loading ? "Syncing" : "Ready"}</StatusBadge>
            <span style={{ color: "var(--text-500)" }}>
              {loading ? "Loading live restaurant data from the API." : "Core modules are connected to the live backend and seeded demo data."}
            </span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
            <Link href="/restaurants" className="ui-button ui-button-secondary">Manage restaurants</Link>
            <Link href="/branches" className="ui-button ui-button-secondary">Manage branches</Link>
            <Link href="/staff" className="ui-button ui-button-secondary">Manage staff</Link>
            <Link href="/menu" className="ui-button ui-button-secondary">Menu demo</Link>
            <Link href="/reservations" className="ui-button ui-button-secondary">Reservations</Link>
            <Link href="/tables" className="ui-button ui-button-secondary">Tables</Link>
            <a href="http://localhost:4000/api/docs" target="_blank" rel="noreferrer" className="ui-button ui-button-ghost">Swagger API docs</a>
          </div>
        </div>
      </Card>
    </main>
  );
}
