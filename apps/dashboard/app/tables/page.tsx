"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AuthGuard } from "../components/auth-guard";
import { clearAuthTokens, apiFetch } from "../lib/api";
import { ModernFloorPlan } from "../components/modern-floor-plan";
import { ReservationsPanel } from "../components/reservations-panel";
import { ModernHeader } from "../components/modern-header";

type FloorPlan = {
  id: string;
  restaurantId: string;
  branchId?: string | null;
  name: string;
  description?: string | null;
  width?: number | null;
  height?: number | null;
};

type RestaurantTable = {
  id: string;
  restaurantId: string;
  branchId?: string | null;
  floorPlanId?: string | null;
  name: string;
  tableNumber?: string | null;
  capacity: number;
  status?: string | null;
  width?: number | null;
  height?: number | null;
  x?: number | null;
  y?: number | null;
  rotation?: number | null;
};

type Restaurant = {
  id: string;
  name: string;
  slug: string;
};

type Reservation = {
  id: string;
  guestName: string;
  time: string;
  partySize: number;
  status: "confirmed" | "pending" | "checked-in";
  tableNumber?: string;
};

export default function TablesPage(): JSX.Element {
  const router = useRouter();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [floorPlans, setFloorPlans] = useState<FloorPlan[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [selectedFloorPlanId, setSelectedFloorPlanId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0] ?? "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRestaurants = useCallback(async (): Promise<Restaurant[]> => {
    const data = await apiFetch<Restaurant[]>("/restaurants");
    const items = Array.isArray(data) ? data : [];
    setRestaurants(items);
    return items;
  }, []);

  const loadFloorPlans = useCallback(
    async (restaurantId?: string | null): Promise<void> => {
      try {
        const data = await apiFetch<FloorPlan[]>("/floors");
        const items = Array.isArray(data) ? data : [];
        setFloorPlans(restaurantId ? items.filter((plan) => plan.restaurantId === restaurantId) : items);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load floor plans");
      }
    },
    []
  );

  const loadTables = useCallback(
    async (restaurantId?: string | null): Promise<void> => {
      try {
        const data = await apiFetch<RestaurantTable[]>("/tables");
        const items = Array.isArray(data) ? data : [];
        setTables(restaurantId ? items.filter((item) => item.restaurantId === restaurantId) : items);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load tables");
      }
    },
    []
  );

  const loadReservations = useCallback(
    async (restaurantId?: string | null): Promise<void> => {
      try {
        const data = await apiFetch<Reservation[]>("/reservations");
        const items = Array.isArray(data) ? data : [];
        setReservations(restaurantId ? items.filter((res) => res.id) : items);
      } catch (err) {
        // Reservations are optional, don't block on failure
        setReservations([]);
      }
    },
    []
  );

  const refreshData = useCallback(
    async (restaurantId?: string | null): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        await Promise.all([loadFloorPlans(restaurantId), loadTables(restaurantId), loadReservations(restaurantId)]);
      } finally {
        setLoading(false);
      }
    },
    [loadFloorPlans, loadTables, loadReservations]
  );

  useEffect(() => {
    const initialize = async (): Promise<void> => {
      try {
        const storedRestaurantId = window.localStorage.getItem("selectedRestaurantId");
        const items = await loadRestaurants();
        const validStoredRestaurantId =
          storedRestaurantId && items.some((restaurant) => restaurant.id === storedRestaurantId)
            ? storedRestaurantId
            : null;
        const fallbackRestaurantId = validStoredRestaurantId ?? items[0]?.id ?? null;
        setSelectedRestaurantId(fallbackRestaurantId);
        await refreshData(fallbackRestaurantId);

        if (fallbackRestaurantId) {
          const floorPlanData = await apiFetch<FloorPlan[]>("/floors");
          const validFloorPlans = Array.isArray(floorPlanData)
            ? floorPlanData.filter((plan) => plan.restaurantId === fallbackRestaurantId)
            : [];
          if (validFloorPlans.length > 0 && !selectedFloorPlanId) {
            setSelectedFloorPlanId(validFloorPlans[0]?.id ?? null);
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to load data";
        if (message.toLowerCase().includes("unauthorized") || message.includes("401")) {
          clearAuthTokens();
          router.replace("/login");
          return;
        }
        setError(message);
        setLoading(false);
      }
    };

    void initialize();
  }, [loadRestaurants, refreshData, router, selectedFloorPlanId]);

  const currentFloorPlan = floorPlans.find((plan) => plan.id === selectedFloorPlanId) || null;
  const currentTables = selectedFloorPlanId
    ? tables.filter((t) => t.floorPlanId === selectedFloorPlanId)
    : tables;

  const mappedTables = currentTables.map((t) => ({
    id: t.id,
    name: t.name,
    ...(t.tableNumber ? { tableNumber: t.tableNumber } : {}),
    capacity: t.capacity,
    status: t.status || "AVAILABLE",
    x: t.x || 0,
    y: t.y || 0,
    width: t.width || 60,
    height: t.height || 60
  }));

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH", "KITCHEN", "DRIVER"]}>
      <ModernHeader title="Floor Plan & Reservations" showBackButton={true} />

      <div
        style={{
          display: "flex",
          height: "calc(100vh - 64px)",
          background: "#f0f4f8",
          marginTop: "64px",
          overflow: "hidden"
        }}
      >
        {/* Left Sidebar - Modern Styling */}
        <div
          style={{
            width: "320px",
            background: "white",
            borderRight: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
            boxShadow: "1px 0 3px rgba(0, 0, 0, 0.05)"
          }}
        >
          {/* Restaurant Section */}
          <div style={{ padding: "1.5rem", borderBottom: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.75rem" }}>
              🏪 Select Restaurant
            </div>
            <select
              value={selectedRestaurantId || ""}
              onChange={(e) => {
                setSelectedRestaurantId(e.target.value);
                window.localStorage.setItem("selectedRestaurantId", e.target.value);
                refreshData(e.target.value);
              }}
              style={{
                width: "100%",
                padding: "0.75rem 1rem",
                border: "1px solid #cbd5e1",
                borderRadius: "0.5rem",
                fontSize: "0.9rem",
                background: "white",
                cursor: "pointer",
                fontWeight: "500",
                color: "#1e293b",
                transition: "all 0.2s"
              }}
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Floor Plans Section */}
          <div style={{ padding: "1.5rem", borderBottom: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "1rem" }}>
              🗺️ Floor Plans ({floorPlans.length})
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {floorPlans.length === 0 ? (
                <div style={{ padding: "1rem", textAlign: "center", color: "#94a3b8", fontSize: "0.875rem" }}>
                  No floor plans available
                </div>
              ) : (
                floorPlans.map((plan) => (
                  <button
                    key={plan.id}
                    onClick={() => setSelectedFloorPlanId(plan.id)}
                    style={{
                      padding: "0.875rem 1rem",
                      background: selectedFloorPlanId === plan.id ? "linear-gradient(135deg, #f97316 0%, #ea580c 100%)" : "#f8fafc",
                      color: selectedFloorPlanId === plan.id ? "white" : "#1e293b",
                      border: selectedFloorPlanId === plan.id ? "1px solid transparent" : "1px solid #e2e8f0",
                      borderRadius: "0.5rem",
                      cursor: "pointer",
                      fontSize: "0.875rem",
                      fontWeight: selectedFloorPlanId === plan.id ? "600" : "500",
                      textAlign: "left",
                      transition: "all 0.2s",
                      boxShadow: selectedFloorPlanId === plan.id ? "0 4px 12px rgba(249, 115, 22, 0.3)" : "none"
                    }}
                    onMouseEnter={(e) => {
                      if (selectedFloorPlanId !== plan.id) {
                        e.currentTarget.style.background = "#f1f5f9";
                        e.currentTarget.style.borderColor = "#cbd5e1";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (selectedFloorPlanId !== plan.id) {
                        e.currentTarget.style.background = "#f8fafc";
                        e.currentTarget.style.borderColor = "#e2e8f0";
                      }
                    }}
                  >
                    <div style={{ fontWeight: "600", marginBottom: "0.25rem" }}>{plan.name}</div>
                    <div style={{ fontSize: "0.75rem", opacity: 0.8 }}>
                      {plan.width}×{plan.height}px • {tables.filter((t) => t.floorPlanId === plan.id).length} tables
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Date Selector Section */}
          <div style={{ padding: "1.5rem" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.75rem" }}>
              📅 Select Date
            </div>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                width: "100%",
                padding: "0.75rem 1rem",
                border: "1px solid #cbd5e1",
                borderRadius: "0.5rem",
                fontSize: "0.9rem",
                background: "white",
                cursor: "pointer",
                fontWeight: "500",
                color: "#1e293b",
                transition: "all 0.2s"
              }}
            />
            <div style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.5rem" }}>
              {new Date(selectedDate).toLocaleDateString("en-US", { month: "long", day: "numeric", weekday: "long" })}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {/* Content Header with Summary */}
          <div
            style={{
              padding: "1.5rem",
              background: "white",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}
          >
            <div>
              <div style={{ fontSize: "0.875rem", color: "#64748b", marginBottom: "0.5rem" }}>
                {new Date(selectedDate).toLocaleDateString("en-US", { month: "short", day: "numeric", weekday: "short" })}
              </div>
              <h2 style={{ margin: 0, fontSize: "1.75rem", fontWeight: "700", color: "#0f172a" }}>
                {currentFloorPlan?.name || "Floor Plan"}
              </h2>
              <div style={{ fontSize: "0.875rem", color: "#94a3b8", marginTop: "0.5rem" }}>
                {mappedTables.length} tables • {mappedTables.filter(t => t.status === "AVAILABLE").length} available
              </div>
            </div>
            {error && (
              <div style={{ padding: "1rem", background: "#fee2e2", color: "#991b1b", borderRadius: "0.5rem", fontSize: "0.875rem", fontWeight: "500", border: "1px solid #fecaca" }}>
                ⚠️ {error}
              </div>
            )}
          </div>

          {/* Floor Plan Canvas - Main Area */}
          <div style={{ flex: 1, overflow: "auto", padding: "2rem", background: "#f0f4f8" }}>
            <ModernFloorPlan
              floorPlan={
                currentFloorPlan
                  ? {
                      id: currentFloorPlan.id,
                      name: currentFloorPlan.name,
                      width: currentFloorPlan.width || 800,
                      height: currentFloorPlan.height || 600
                    }
                  : null
              }
              tables={mappedTables}
              reservations={reservations}
              loading={loading}
            />
          </div>
        </div>

        {/* Right Sidebar - Reservations Panel */}
        <div
          style={{
            width: "360px",
            display: "flex",
            flexDirection: "column",
            background: "white",
            borderLeft: "1px solid #e2e8f0",
            boxShadow: "-1px 0 3px rgba(0, 0, 0, 0.05)"
          }}
        >
          <ReservationsPanel
            reservations={reservations}
            totalCount={reservations.length}
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
          />
        </div>
      </div>
    </AuthGuard>
  );
}
