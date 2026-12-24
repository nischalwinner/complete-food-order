"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";
import { apiFetch, getAccessToken, getRoleFromToken } from "../lib/api";

type StaffMember = {
  id: string;
  restaurantId: string;
  branchId?: string | null;
  userId: string;
  role: string;
  status?: string | null;
};

type StaffForm = {
  restaurantId: string;
  branchId: string;
  userId: string;
  role: string;
};

export default function StaffPage(): JSX.Element {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [form, setForm] = useState<StaffForm>({ restaurantId: "", branchId: "", userId: "", role: "MANAGER" });
  const [submitting, setSubmitting] = useState(false);
  const [canManage, setCanManage] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function loadStaff(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<StaffMember[]>("/staff");
      setStaff(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load staff");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const storedRestaurantId = window.localStorage.getItem("selectedRestaurantId");
    if (storedRestaurantId) {
      setSelectedRestaurantId(storedRestaurantId);
      setForm((current) => ({ ...current, restaurantId: storedRestaurantId }));
    }
    const role = getRoleFromToken(getAccessToken());
    setCanManage(role === "SUPER_ADMIN" || role === "RESTAURANT_OWNER");
    void loadStaff();
  }, []);

  async function changeStatus(id: string, status: "ACTIVE" | "SUSPENDED"): Promise<void> {
    setUpdatingId(id);
    setError(null);
    try {
      await apiFetch<StaffMember>(`/staff/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
      await loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update staff status");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch<StaffMember>(`/staff/${form.restaurantId}/invite`, {
        method: "POST",
        body: JSON.stringify({ userId: form.userId, role: form.role, branchId: form.branchId || undefined })
      });
      setForm({ restaurantId: "", branchId: "", userId: "", role: "MANAGER" });
      await loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to invite staff");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER", "FOH", "KITCHEN", "DRIVER"]}>
      <AppShell title="Staff" description="Invite and review staff members for restaurant branches.">
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "0.75rem", marginBottom: "1.5rem", maxWidth: "480px" }}>
          <label>
            <div>Restaurant ID</div>
            <input value={form.restaurantId} onChange={(event) => setForm({ ...form, restaurantId: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Branch ID</div>
            <input value={form.branchId} onChange={(event) => setForm({ ...form, branchId: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>User ID</div>
            <input value={form.userId} onChange={(event) => setForm({ ...form, userId: event.target.value })} style={{ width: "100%", padding: "0.6rem" }} />
          </label>
          <label>
            <div>Role</div>
            <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} style={{ width: "100%", padding: "0.6rem" }}>
              <option value="MANAGER">MANAGER</option>
              <option value="FOH">FOH</option>
              <option value="KITCHEN">KITCHEN</option>
              <option value="DRIVER">DRIVER</option>
            </select>
          </label>
          <button type="submit" disabled={submitting} style={{ padding: "0.7rem 1rem", cursor: "pointer" }}>
            {submitting ? "Inviting…" : "Invite staff"}
          </button>
        </form>

        <div style={{ marginBottom: "0.5rem", color: "#334155" }}>
          {selectedRestaurantId ? `Selected restaurant: ${selectedRestaurantId}` : "Choose a restaurant in the Restaurants page to prefill this section."}
        </div>

        {loading ? <p>Loading staff…</p> : null}
        {error ? <p style={{ color: "#b91c1c" }}>{error}</p> : null}

        <ul style={{ display: "grid", gap: "0.7rem", paddingLeft: "1rem" }}>
          {staff.map((member) => (
            <li key={member.id} style={{ background: "white", padding: "0.8rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <strong>{member.role}</strong> — user {member.userId}
              <div style={{ color: "#64748b" }}>Restaurant: {member.restaurantId}</div>
              <div style={{ color: "#64748b" }}>Branch: {member.branchId ?? "Unassigned"}</div>
              <div style={{ color: "#64748b" }}>Status: {member.status ?? "Unknown"}</div>
              {canManage ? (
                <button
                  type="button"
                  disabled={updatingId === member.id}
                  onClick={() => void changeStatus(member.id, member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE")}
                  style={{ marginTop: "0.5rem", padding: "0.4rem 0.8rem", cursor: "pointer" }}
                >
                  {member.status === "ACTIVE" ? "Suspend" : "Activate"}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </AppShell>
    </AuthGuard>
  );
}
