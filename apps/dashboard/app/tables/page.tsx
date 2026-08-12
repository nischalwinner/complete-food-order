"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch } from "../lib/api";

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

type FloorPlanForm = {
  restaurantId: string;
  branchId: string;
  name: string;
  description: string;
  width: string;
  height: string;
};

type TableForm = {
  restaurantId: string;
  branchId: string;
  floorPlanId: string;
  name: string;
  tableNumber: string;
  capacity: string;
  status: string;
  width: string;
  height: string;
  x: string;
  y: string;
  rotation: string;
};

export default function TablesPage(): JSX.Element {
  const [floorPlans, setFloorPlans] = useState<FloorPlan[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submittingFloorPlan, setSubmittingFloorPlan] = useState(false);
  const [submittingTable, setSubmittingTable] = useState(false);
  const [floorPlanForm, setFloorPlanForm] = useState<FloorPlanForm>({
    restaurantId: "",
    branchId: "",
    name: "",
    description: "",
    width: "800",
    height: "600"
  });
  const [tableForm, setTableForm] = useState<TableForm>({
    restaurantId: "",
    branchId: "",
    floorPlanId: "",
    name: "",
    tableNumber: "",
    capacity: "2",
    status: "AVAILABLE",
    width: "80",
    height: "80",
    x: "0",
    y: "0",
    rotation: "0"
  });

  const loadFloorPlans = useCallback(async (restaurantId?: string | null): Promise<void> => {
    try {
      const data = await apiFetch<FloorPlan[]>("/floors");
      const items = Array.isArray(data) ? data : [];
      setFloorPlans(restaurantId ? items.filter((plan) => plan.restaurantId === restaurantId) : items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load floor plans");
    }
  }, []);

  const loadTables = useCallback(async (restaurantId?: string | null): Promise<void> => {
    try {
      const data = await apiFetch<RestaurantTable[]>("/tables");
      const items = Array.isArray(data) ? data : [];
      setTables(restaurantId ? items.filter((item) => item.restaurantId === restaurantId) : items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load tables");
    }
  }, []);

  const refreshData = useCallback(async (restaurantId?: string | null): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([loadFloorPlans(restaurantId), loadTables(restaurantId)]);
    } finally {
      setLoading(false);
    }
  }, [loadFloorPlans, loadTables]);

  useEffect(() => {
    const storedRestaurantId = window.localStorage.getItem("selectedRestaurantId");
    if (storedRestaurantId) {
      setSelectedRestaurantId(storedRestaurantId);
      setFloorPlanForm((current) => ({ ...current, restaurantId: storedRestaurantId }));
      setTableForm((current) => ({ ...current, restaurantId: storedRestaurantId }));
    }
    void refreshData(storedRestaurantId);
  }, [refreshData]);

  async function handleCreateFloorPlan(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const restaurantId = selectedRestaurantId ?? floorPlanForm.restaurantId;
    if (!restaurantId) {
      setError("Select a restaurant before creating a floor plan.");
      return;
    }

    setSubmittingFloorPlan(true);
    setError(null);
    try {
      await apiFetch<FloorPlan>("/floors", {
        method: "POST",
        body: JSON.stringify({
          restaurantId,
          branchId: floorPlanForm.branchId || undefined,
          name: floorPlanForm.name,
          description: floorPlanForm.description || undefined,
          width: Number(floorPlanForm.width),
          height: Number(floorPlanForm.height)
        })
      });
      setFloorPlanForm({ restaurantId, branchId: "", name: "", description: "", width: "800", height: "600" });
      await refreshData(restaurantId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create floor plan");
    } finally {
      setSubmittingFloorPlan(false);
    }
  }

  async function handleCreateTable(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const restaurantId = selectedRestaurantId ?? tableForm.restaurantId;
    if (!restaurantId) {
      setError("Select a restaurant before creating a table.");
      return;
    }

    setSubmittingTable(true);
    setError(null);
    try {
      await apiFetch<RestaurantTable>("/tables", {
        method: "POST",
        body: JSON.stringify({
          restaurantId,
          branchId: tableForm.branchId || undefined,
          floorPlanId: tableForm.floorPlanId || undefined,
          name: tableForm.name,
          tableNumber: tableForm.tableNumber || undefined,
          capacity: Number(tableForm.capacity),
          status: tableForm.status,
          width: Number(tableForm.width),
          height: Number(tableForm.height),
          x: Number(tableForm.x),
          y: Number(tableForm.y),
          rotation: Number(tableForm.rotation)
        })
      });
      setTableForm({
        restaurantId,
        branchId: "",
        floorPlanId: "",
        name: "",
        tableNumber: "",
        capacity: "2",
        status: "AVAILABLE",
        width: "80",
        height: "80",
        x: "0",
        y: "0",
        rotation: "0"
      });
      await refreshData(restaurantId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create table");
    } finally {
      setSubmittingTable(false);
    }
  }

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH", "KITCHEN", "DRIVER"]}>
      <AppShell title="Tables & Floor Plans" description="Manage restaurant seating layouts and table availability for the selected restaurant.">
        {selectedRestaurantId ? (
          <div style={{ color: "#334155", marginBottom: "1.25rem" }}>Selected restaurant: {selectedRestaurantId}</div>
        ) : null}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1.5rem" }}>
          <section style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1rem" }}>
            <h2 style={{ marginTop: 0 }}>Create floor plan</h2>
            <form onSubmit={handleCreateFloorPlan} style={{ display: "grid", gap: "0.75rem" }}>
              <label>
                <div>Name</div>
                <input value={floorPlanForm.name} onChange={(event) => setFloorPlanForm({ ...floorPlanForm, name: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
              </label>
              <label>
                <div>Description</div>
                <input value={floorPlanForm.description} onChange={(event) => setFloorPlanForm({ ...floorPlanForm, description: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <label>
                  <div>Branch ID</div>
                  <input value={floorPlanForm.branchId} onChange={(event) => setFloorPlanForm({ ...floorPlanForm, branchId: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
                <div />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <label>
                  <div>Width</div>
                  <input type="number" min={1} value={floorPlanForm.width} onChange={(event) => setFloorPlanForm({ ...floorPlanForm, width: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
                <label>
                  <div>Height</div>
                  <input type="number" min={1} value={floorPlanForm.height} onChange={(event) => setFloorPlanForm({ ...floorPlanForm, height: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
              </div>
              <button type="submit" disabled={submittingFloorPlan || !selectedRestaurantId} style={{ padding: "0.7rem 1rem", cursor: "pointer" }}>
                {submittingFloorPlan ? "Creating…" : "Create floor plan"}
              </button>
            </form>
          </section>

          <section style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1rem" }}>
            <h2 style={{ marginTop: 0 }}>Create table</h2>
            <form onSubmit={handleCreateTable} style={{ display: "grid", gap: "0.75rem" }}>
              <label>
                <div>Name</div>
                <input value={tableForm.name} onChange={(event) => setTableForm({ ...tableForm, name: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <label>
                  <div>Table number</div>
                  <input value={tableForm.tableNumber} onChange={(event) => setTableForm({ ...tableForm, tableNumber: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
                <label>
                  <div>Capacity</div>
                  <input type="number" min={1} value={tableForm.capacity} onChange={(event) => setTableForm({ ...tableForm, capacity: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <label>
                  <div>Branch ID</div>
                  <input value={tableForm.branchId} onChange={(event) => setTableForm({ ...tableForm, branchId: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
                <label>
                  <div>Floor plan ID</div>
                  <input value={tableForm.floorPlanId} onChange={(event) => setTableForm({ ...tableForm, floorPlanId: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
              </div>
              <label>
                <div>Status</div>
                <select value={tableForm.status} onChange={(event) => setTableForm({ ...tableForm, status: event.target.value })} style={{ width: "100%", padding: "0.6rem" }}>
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="RESERVED">RESERVED</option>
                  <option value="OCCUPIED">OCCUPIED</option>
                  <option value="CLEANING">CLEANING</option>
                </select>
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "0.75rem" }}>
                <label>
                  <div>Width</div>
                  <input type="number" value={tableForm.width} onChange={(event) => setTableForm({ ...tableForm, width: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
                <label>
                  <div>Height</div>
                  <input type="number" value={tableForm.height} onChange={(event) => setTableForm({ ...tableForm, height: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
                <label>
                  <div>X</div>
                  <input type="number" value={tableForm.x} onChange={(event) => setTableForm({ ...tableForm, x: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
                <label>
                  <div>Y</div>
                  <input type="number" value={tableForm.y} onChange={(event) => setTableForm({ ...tableForm, y: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
                </label>
              </div>
              <label>
                <div>Rotation</div>
                <input type="number" value={tableForm.rotation} onChange={(event) => setTableForm({ ...tableForm, rotation: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
              </label>
              <button type="submit" disabled={submittingTable || !selectedRestaurantId} style={{ padding: "0.7rem 1rem", cursor: "pointer" }}>
                {submittingTable ? "Creating…" : "Create table"}
              </button>
            </form>
          </section>
        </div>

        {loading ? <p>Loading floor plans and tables…</p> : null}
        {error ? <p style={{ color: "#b91c1c" }}>{error}</p> : null}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginTop: "1.5rem" }}>
          <section>
            <h2>Floor plans</h2>
            <ul style={{ display: "grid", gap: "0.7rem", paddingLeft: "1rem" }}>
              {floorPlans.map((plan) => (
                <li key={plan.id} style={{ background: "white", padding: "0.8rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <strong>{plan.name}</strong>
                  <div style={{ color: "#64748b" }}>{plan.description ?? "No description"}</div>
                  <div style={{ color: "#64748b" }}>Size: {plan.width ?? 800} x {plan.height ?? 600}</div>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Tables</h2>
            <ul style={{ display: "grid", gap: "0.7rem", paddingLeft: "1rem" }}>
              {tables.map((table) => (
                <li key={table.id} style={{ background: "white", padding: "0.8rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <strong>{table.name}</strong> — {table.tableNumber ?? "No number"}
                  <div style={{ color: "#64748b" }}>Capacity: {table.capacity}, Status: {table.status ?? "AVAILABLE"}</div>
                  {table.branchId ? <div style={{ color: "#64748b" }}>Branch: {table.branchId}</div> : null}
                  {table.floorPlanId ? <div style={{ color: "#64748b" }}>Floor plan: {table.floorPlanId}</div> : null}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </AppShell>
    </AuthGuard>
  );
}
