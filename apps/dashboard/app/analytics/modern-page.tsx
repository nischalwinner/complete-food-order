"use client";
import { useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton, StatCard } from "../components/modern-ui";
import { FilterBadge } from "../components/modern-advanced";

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState("week");

  const stats = {
    revenue: "£12,480.50",
    orders: 186,
    avgOrder: "£67.10",
    customers: 142,
    trending: "+18%"
  };

  const dayData = [
    { day: "Mon", orders: 24, revenue: 1620 },
    { day: "Tue", orders: 32, revenue: 2140 },
    { day: "Wed", orders: 28, revenue: 1880 },
    { day: "Thu", orders: 35, revenue: 2350 },
    { day: "Fri", orders: 45, revenue: 3020 },
    { day: "Sat", orders: 52, revenue: 3480 },
    { day: "Sun", orders: 42, revenue: 2890 }
  ];

  const maxRevenue = Math.max(...dayData.map((d) => d.revenue));

  return (
    <>
      <ModernHeader title="Analytics" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <PageHeader title="Analytics" icon="📊" />

          {/* Date Range Filter */}
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
            {(["week", "month", "quarter", "year"] as const).map((range) => (
              <FilterBadge
                key={range}
                label={range.charAt(0).toUpperCase() + range.slice(1)}
                active={dateRange === range}
                onClick={() => setDateRange(range)}
                variant={dateRange === range ? "primary" : "default"}
              />
            ))}
          </div>

          {/* Key Metrics */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
            <StatCard icon="💷" label="Total Revenue" value={stats.revenue} color="orange" trend="up" trendValue="18% increase" />
            <StatCard icon="📋" label="Total Orders" value={stats.orders} color="blue" />
            <StatCard icon="💰" label="Avg Order Value" value={stats.avgOrder} color="green" />
            <StatCard icon="👥" label="Customers" value={stats.customers} color="purple" />
          </div>

          {/* Revenue Chart */}
          <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "2rem", marginBottom: "2rem" }}>
            <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
              Revenue Overview
            </h2>
            <div style={{ height: "300px", display: "flex", alignItems: "flex-end", gap: "1rem", justifyContent: "space-around" }}>
              {dayData.map((day) => {
                const heightPercent = (day.revenue / maxRevenue) * 100;
                return (
                  <div key={day.day} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", flex: 1 }}>
                    <div
                      style={{
                        width: "100%",
                        height: `${heightPercent}%`,
                        background: "linear-gradient(180deg, #f97316 0%, #ea580c 100%)",
                        borderRadius: "0.375rem 0.375rem 0 0",
                        position: "relative",
                        transition: "all 0.2s"
                      }}
                      title={`£${day.revenue}`}
                    />
                    <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "#334155" }}>
                      {day.day}
                    </span>
                    <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                      £{(day.revenue / 100).toFixed(0)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Orders and Customers Comparison */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
            {/* Top Menu Items */}
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "1.5rem" }}>
              <h3 style={{ margin: "0 0 1rem 0", fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                Top Menu Items
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {[
                  { name: "Grilled Salmon", orders: 48, revenue: 2400 },
                  { name: "Pasta Carbonara", orders: 42, revenue: 1890 },
                  { name: "Ribeye Steak", orders: 38, revenue: 2280 },
                  { name: "Caesar Salad", orders: 35, revenue: 700 },
                  { name: "Chocolate Cake", orders: 32, revenue: 480 }
                ].map((item, idx) => (
                  <div key={item.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "0.75rem", borderBottom: "1px solid #e2e8f0" }}>
                    <div>
                      <div style={{ fontWeight: 600, color: "#0f172a", marginBottom: "0.25rem" }}>
                        {idx + 1}. {item.name}
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
                        {item.orders} orders • £{item.revenue}
                      </div>
                    </div>
                    <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#f97316" }}>
                      {((item.orders / 186) * 100).toFixed(0)}%
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Peak Hours */}
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "1.5rem" }}>
              <h3 style={{ margin: "0 0 1rem 0", fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                Peak Hours
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {[
                  { time: "6:00 PM - 7:00 PM", orders: 32, busy: 95 },
                  { time: "7:00 PM - 8:00 PM", orders: 38, busy: 100 },
                  { time: "8:00 PM - 9:00 PM", orders: 35, busy: 92 },
                  { time: "5:00 PM - 6:00 PM", orders: 28, busy: 78 },
                  { time: "12:00 PM - 1:00 PM", orders: 26, busy: 72 }
                ].map((hour, idx) => (
                  <div key={hour.time} style={{ display: "flex", flexDirection: "column", gap: "0.5rem", paddingBottom: "0.75rem", borderBottom: "1px solid #e2e8f0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <div style={{ fontWeight: 600, color: "#0f172a" }}>
                        {idx + 1}. {hour.time}
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#f97316", fontWeight: 600 }}>
                        {hour.orders} orders
                      </div>
                    </div>
                    <div style={{ width: "100%", height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${hour.busy}%`,
                          height: "100%",
                          background: "linear-gradient(90deg, #f97316 0%, #ea580c 100%)",
                          transition: "width 0.3s"
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
