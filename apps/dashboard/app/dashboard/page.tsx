"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { StatCard, ModernCard, PageHeader, ModernButton, EmptyState } from "../components/modern-ui";
import { ModernHeader } from "../components/modern-header";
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

const navigationItems = [
  {
    title: "Restaurants",
    description: "Manage all your restaurant locations",
    icon: "🏪",
    href: "/restaurants",
    color: "orange" as const
  },
  {
    title: "Branches",
    description: "Organize branch-level operations",
    icon: "🏢",
    href: "/branches",
    color: "blue" as const
  },
  {
    title: "Staff Management",
    description: "Manage roles and permissions",
    icon: "👥",
    href: "/staff",
    color: "purple" as const
  },
  {
    title: "Menu",
    description: "Categories, items, and modifiers",
    icon: "📋",
    href: "/menu",
    color: "green" as const
  },
  {
    title: "Reservations",
    description: "Booking and table management",
    icon: "📅",
    href: "/reservations",
    color: "blue" as const
  },
  {
    title: "Floor Plan",
    description: "Table layout and status",
    icon: "🪑",
    href: "/tables",
    color: "orange" as const
  },
  {
    title: "Orders & POS",
    description: "Order management and payments",
    icon: "💳",
    href: "/pos",
    color: "green" as const
  },
  {
    title: "Analytics",
    description: "Sales and performance insights",
    icon: "📊",
    href: "/analytics",
    color: "purple" as const
  }
];

export default function DashboardPage(): JSX.Element {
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
    <>
      <ModernHeader title="Dashboard" showBackButton={false} />

      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          {/* Page Header */}
          <PageHeader
            title="Welcome to RestaurantOS"
            description="Manage your entire restaurant operations from one powerful platform"
            icon="🍽️"
          />

          {/* Key Metrics */}
          <div style={{ marginBottom: "2rem" }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: "700", color: "#0f172a", marginBottom: "1rem" }}>Quick Stats</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem" }}>
              <StatCard
                icon="🏪"
                label="Active Restaurants"
                value={loading ? "..." : summary.restaurants}
                color="orange"
                trend={summary.restaurants > 0 ? "up" : "neutral"}
                trendValue={summary.restaurants > 0 ? "Operational" : "Setup required"}
              />
              <StatCard
                icon="🏢"
                label="Branches"
                value={loading ? "..." : summary.branches}
                color="blue"
              />
              <StatCard
                icon="👥"
                label="Team Members"
                value={loading ? "..." : summary.staff}
                color="purple"
              />
              <StatCard
                icon="📅"
                label="Reservations"
                value={loading ? "..." : summary.reservations}
                color="green"
                trend={summary.reservations > 5 ? "up" : "neutral"}
                trendValue={summary.reservations > 5 ? "Active bookings" : "Awaiting bookings"}
              />
            </div>
          </div>

          {/* Quick Access Grid */}
          <div style={{ marginBottom: "2rem" }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: "700", color: "#0f172a", marginBottom: "1rem" }}>Quick Access</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.5rem" }}>
              {navigationItems.map((item) => (
                <Link key={item.href} href={item.href} style={{ textDecoration: "none" }}>
                  <ModernCard interactive={true}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem" }}>
                      <div
                        style={{
                          fontSize: "2.5rem",
                          width: "60px",
                          height: "60px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: "#f8fafc",
                          borderRadius: "0.75rem"
                        }}
                      >
                        {item.icon}
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1rem", fontWeight: "700", color: "#0f172a" }}>
                          {item.title}
                        </h3>
                        <p style={{ margin: 0, fontSize: "0.875rem", color: "#64748b" }}>
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </ModernCard>
                </Link>
              ))}
            </div>
          </div>

          {/* Today's Performance */}
          <div style={{ marginBottom: "2rem" }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: "700", color: "#0f172a", marginBottom: "1rem" }}>Today&apos;s Performance</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.5rem" }}>
              <div style={{ background: "white", borderRadius: "0.875rem", padding: "1.5rem", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "1rem", color: "#64748b", marginBottom: "0.5rem" }}>Orders</div>
                <div style={{ fontSize: "2rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.5rem" }}>
                  24
                </div>
                <div style={{ fontSize: "0.875rem", color: "#22c55e", fontWeight: 600 }}>
                  ↑ 12% from yesterday
                </div>
              </div>

              <div style={{ background: "white", borderRadius: "0.875rem", padding: "1.5rem", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "1rem", color: "#64748b", marginBottom: "0.5rem" }}>Revenue</div>
                <div style={{ fontSize: "2rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.5rem" }}>
                  £3,240
                </div>
                <div style={{ fontSize: "0.875rem", color: "#22c55e", fontWeight: 600 }}>
                  ↑ 8% from yesterday
                </div>
              </div>

              <div style={{ background: "white", borderRadius: "0.875rem", padding: "1.5rem", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "1rem", color: "#64748b", marginBottom: "0.5rem" }}>Avg. Order Value</div>
                <div style={{ fontSize: "2rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.5rem" }}>
                  £135
                </div>
                <div style={{ fontSize: "0.875rem", color: "#94a3b8", fontWeight: 600 }}>
                  → No change
                </div>
              </div>

              <div style={{ background: "white", borderRadius: "0.875rem", padding: "1.5rem", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "1rem", color: "#64748b", marginBottom: "0.5rem" }}>Occupancy</div>
                <div style={{ fontSize: "2rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.5rem" }}>
                  78%
                </div>
                <div style={{ fontSize: "0.875rem", color: "#22c55e", fontWeight: 600 }}>
                  ↑ 5% from yesterday
                </div>
              </div>
            </div>
          </div>

          {/* Upcoming Reservations & Recent Activity */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "2rem" }}>
            {/* Upcoming Reservations */}
            <ModernCard title="📅 Upcoming Reservations">
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem", background: "#f8fafc", borderRadius: "0.5rem" }}>
                  <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>Smith Party</div>
                    <div style={{ fontSize: "0.85rem", color: "#64748b" }}>🕐 6:30 PM • 👥 4 guests</div>
                  </div>
                  <div style={{ background: "#f97316", color: "white", padding: "0.25rem 0.75rem", borderRadius: "0.375rem", fontSize: "0.8rem", fontWeight: 600 }}>
                    Confirmed
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem", background: "#f8fafc", borderRadius: "0.5rem" }}>
                  <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>Johnson Family</div>
                    <div style={{ fontSize: "0.85rem", color: "#64748b" }}>🕐 7:15 PM • 👥 6 guests</div>
                  </div>
                  <div style={{ background: "#f59e0b", color: "white", padding: "0.25rem 0.75rem", borderRadius: "0.375rem", fontSize: "0.8rem", fontWeight: 600 }}>
                    Pending
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem", background: "#f8fafc", borderRadius: "0.5rem" }}>
                  <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>Williams Party</div>
                    <div style={{ fontSize: "0.85rem", color: "#64748b" }}>🕐 8:00 PM • 👥 2 guests</div>
                  </div>
                  <div style={{ background: "#3b82f6", color: "white", padding: "0.25rem 0.75rem", borderRadius: "0.375rem", fontSize: "0.8rem", fontWeight: 600 }}>
                    Checked In
                  </div>
                </div>

                <Link href="/reservations" style={{ textDecoration: "none" }}>
                  <ModernButton variant="secondary" fullWidth={true}>
                    View all reservations →
                  </ModernButton>
                </Link>
              </div>
            </ModernCard>

            {/* Recent Activity */}
            <ModernCard title="📋 Recent Activity">
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div style={{ display: "flex", gap: "1rem", paddingBottom: "1rem", borderBottom: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: "1.5rem" }}>✓</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: "#0f172a", fontSize: "0.9rem" }}>New reservation created</div>
                    <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>15 minutes ago</div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "1rem", paddingBottom: "1rem", borderBottom: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: "1.5rem" }}>💳</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: "#0f172a", fontSize: "0.9rem" }}>Payment processed</div>
                    <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>32 minutes ago</div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "1rem", paddingBottom: "1rem", borderBottom: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: "1.5rem" }}>👥</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: "#0f172a", fontSize: "0.9rem" }}>New staff member added</div>
                    <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>1 hour ago</div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "1rem" }}>
                  <div style={{ fontSize: "1.5rem" }}>📋</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: "#0f172a", fontSize: "0.9rem" }}>Menu updated</div>
                    <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>2 hours ago</div>
                  </div>
                </div>
              </div>
            </ModernCard>
          </div>

          {/* Status and Quick Actions */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "2rem" }}>
            {/* System Status */}
            <ModernCard title="🔌 System Status" icon="">
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem", background: "#f0fdf4", borderRadius: "0.5rem", border: "1px solid #bbf7d0" }}>
                  <div>
                    <div style={{ fontWeight: "700", color: "#166534", marginBottom: "0.25rem" }}>API Backend</div>
                    <div style={{ fontSize: "0.875rem", color: "#15803d" }}>Connected to port 4000</div>
                  </div>
                  <div style={{ fontSize: "1.5rem" }}>✓</div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem", background: "#f0fdf4", borderRadius: "0.5rem", border: "1px solid #bbf7d0" }}>
                  <div>
                    <div style={{ fontWeight: "700", color: "#166534", marginBottom: "0.25rem" }}>Database</div>
                    <div style={{ fontSize: "0.875rem", color: "#15803d" }}>Demo data loaded</div>
                  </div>
                  <div style={{ fontSize: "1.5rem" }}>✓</div>
                </div>
              </div>
            </ModernCard>

            {/* Getting Started */}
            <ModernCard title="🚀 Getting Started" icon="">
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <p style={{ margin: 0, color: "#64748b", fontSize: "0.875rem" }}>
                  Start managing your restaurant operations:
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  <Link href="/restaurants" style={{ textDecoration: "none" }}>
                    <ModernButton variant="secondary" fullWidth={true}>
                      → Set up restaurants
                    </ModernButton>
                  </Link>
                  <Link href="/staff" style={{ textDecoration: "none" }}>
                    <ModernButton variant="secondary" fullWidth={true}>
                      → Invite team members
                    </ModernButton>
                  </Link>
                  <Link href="/menu" style={{ textDecoration: "none" }}>
                    <ModernButton variant="secondary" fullWidth={true}>
                      → Create menu
                    </ModernButton>
                  </Link>
                </div>
              </div>
            </ModernCard>
          </div>

          {/* Documentation */}
          <ModernCard title="📚 Documentation & API">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <h4 style={{ margin: "0 0 0.75rem 0", fontSize: "0.95rem", fontWeight: "700", color: "#0f172a" }}>
                  Developer Resources
                </h4>
                <p style={{ margin: "0 0 1rem 0", fontSize: "0.875rem", color: "#64748b" }}>
                  Access the complete API documentation and integration guides.
                </p>
                <a href="http://localhost:4000/api/docs" target="_blank" rel="noreferrer">
                  <ModernButton variant="secondary" fullWidth={true}>
                    📖 View API Docs
                  </ModernButton>
                </a>
              </div>
              <div>
                <h4 style={{ margin: "0 0 0.75rem 0", fontSize: "0.95rem", fontWeight: "700", color: "#0f172a" }}>
                  Demo Features
                </h4>
                <p style={{ margin: "0 0 1rem 0", fontSize: "0.875rem", color: "#64748b" }}>
                  Demo Restaurant and data are pre-loaded. Try the interactive features now.
                </p>
                <Link href="/tables" style={{ textDecoration: "none" }}>
                  <ModernButton variant="success" fullWidth={true}>
                    🪑 Explore Floor Plan
                  </ModernButton>
                </Link>
              </div>
            </div>
          </ModernCard>
        </div>
      </div>
    </>
  );
}
