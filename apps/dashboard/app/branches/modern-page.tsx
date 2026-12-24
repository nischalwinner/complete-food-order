"use client";
import { useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton, StatCard } from "../components/modern-ui";
import { ModernTable, FormField, FormInput } from "../components/modern-forms";
import { Modal, ModernSearch } from "../components/modern-advanced";

interface Branch {
  id: string;
  name: string;
  restaurant: string;
  location: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  staff: number;
  tables: number;
  status: "active" | "inactive";
}

const demoBranches: Branch[] = [
  {
    id: "1",
    name: "Downtown Branch",
    restaurant: "Main Restaurant",
    location: "450 Market St",
    city: "New York",
    state: "NY",
    phone: "+1-555-0001",
    email: "downtown@restaurant.com",
    staff: 12,
    tables: 8,
    status: "active"
  },
  {
    id: "2",
    name: "The Food Place",
    restaurant: "Main Restaurant",
    location: "850 Elm Ave",
    city: "New York",
    state: "NY",
    phone: "+1-555-0010",
    email: "elmave@restaurant.com",
    staff: 8,
    tables: 6,
    status: "active"
  },
  {
    id: "3",
    name: "Uptown Café",
    restaurant: "Main Restaurant",
    location: "450 Oak Dr",
    city: "New York",
    state: "NY",
    phone: "+1-555-0011",
    email: "uptown@restaurant.com",
    staff: 15,
    tables: 10,
    status: "active"
  },
  {
    id: "4",
    name: "Suburban Bistro",
    restaurant: "Main Restaurant",
    location: "230 Pine Rd",
    city: "Boston",
    state: "MA",
    phone: "+1-555-0012",
    email: "suburban@restaurant.com",
    staff: 6,
    tables: 4,
    status: "inactive"
  },
  {
    id: "5",
    name: "Airport Location",
    restaurant: "Main Restaurant",
    location: "100 Terminal Way",
    city: "New York",
    state: "NY",
    phone: "+1-555-0013",
    email: "airport@restaurant.com",
    staff: 10,
    tables: 5,
    status: "active"
  }
];

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>(demoBranches);
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const filteredBranches = branches.filter(
    (branch) =>
      branch.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      branch.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      branch.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: branches.length,
    active: branches.filter((b) => b.status === "active").length,
    inactive: branches.filter((b) => b.status === "inactive").length,
    totalStaff: branches.reduce((sum, b) => sum + b.staff, 0)
  };

  return (
    <>
      <ModernHeader title="Branches" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <PageHeader title="Branches" icon="🏢" />

          {/* Stats Row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
            <StatCard icon="🏢" label="Total Branches" value={stats.total} color="orange" />
            <StatCard icon="✓" label="Active" value={stats.active} color="green" />
            <StatCard icon="⏸" label="Inactive" value={stats.inactive} color="red" />
            <StatCard icon="👥" label="Total Staff" value={stats.totalStaff} color="purple" />
          </div>

          {/* Search and Action */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "1rem", marginBottom: "1.5rem", alignItems: "start" }}>
            <ModernSearch value={searchTerm} onChange={setSearchTerm} placeholder="Search by name, location, or city..." />
            <ModernButton onClick={() => setShowCreateModal(true)} variant="primary">
              + Add Branch
            </ModernButton>
          </div>

          {/* Branches Cards Grid */}
          {filteredBranches.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.5rem" }}>
              {filteredBranches.map((branch) => (
                <div
                  key={branch.id}
                  style={{
                    background: "white",
                    borderRadius: "0.875rem",
                    border: "1px solid #e2e8f0",
                    padding: "1.5rem",
                    transition: "all 0.2s ease"
                  }}
                >
                  {/* Header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "1rem" }}>
                    <div>
                      <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                        {branch.name}
                      </h3>
                      <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                        {branch.restaurant}
                      </p>
                    </div>
                    <div
                      style={{
                        background: branch.status === "active" ? "#dcfce7" : "#fee2e2",
                        color: branch.status === "active" ? "#166534" : "#991b1b",
                        padding: "0.25rem 0.75rem",
                        borderRadius: "0.375rem",
                        fontSize: "0.75rem",
                        fontWeight: 600
                      }}
                    >
                      {branch.status === "active" ? "✓ Active" : "⊘ Inactive"}
                    </div>
                  </div>

                  {/* Details */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
                    <div>
                      <div style={{ color: "#64748b", fontSize: "0.8rem", marginBottom: "0.25rem" }}>Location</div>
                      <div style={{ color: "#0f172a", fontWeight: 500 }}>
                        {branch.location}, {branch.city}, {branch.state}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: "#64748b", fontSize: "0.8rem", marginBottom: "0.25rem" }}>Contact</div>
                      <div style={{ color: "#0f172a", fontWeight: 500 }}>
                        {branch.phone} • {branch.email}
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem", paddingTop: "1rem", borderTop: "1px solid #e2e8f0" }}>
                    <div>
                      <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#0f172a" }}>
                        {branch.staff}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Staff Members</div>
                    </div>
                    <div>
                      <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#0f172a" }}>
                        {branch.tables}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Dining Tables</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                    <button
                      onClick={() => setEditingId(branch.id)}
                      style={{
                        background: "#f97316",
                        color: "white",
                        border: "none",
                        padding: "0.5rem",
                        borderRadius: "0.375rem",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        transition: "all 0.2s"
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(branch.id)}
                      style={{
                        background: "#ef4444",
                        color: "white",
                        border: "none",
                        padding: "0.5rem",
                        borderRadius: "0.375rem",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        transition: "all 0.2s"
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "3rem", background: "white", borderRadius: "0.875rem", border: "2px dashed #e2e8f0" }}>
              <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🏢</div>
              <h3 style={{ fontSize: "1.125rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.5rem" }}>
                No branches found
              </h3>
              <p style={{ color: "#64748b", marginBottom: "1.5rem" }}>
                {searchTerm ? "Try adjusting your search terms" : "Create your first branch to get started"}
              </p>
              <ModernButton onClick={() => setShowCreateModal(true)} variant="primary">
                Create Branch
              </ModernButton>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Modal isOpen={showCreateModal || !!editingId} onClose={() => { setShowCreateModal(false); setEditingId(null); }} title={editingId ? "Edit Branch" : "Create New Branch"} size="md">
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <FormField label="Branch Name *">
            <FormInput placeholder="Enter branch name..." />
          </FormField>
          <FormField label="Location Address *">
            <FormInput placeholder="Street address..." />
          </FormField>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <FormField label="City *">
              <FormInput placeholder="City..." />
            </FormField>
            <FormField label="State *">
              <FormInput placeholder="State..." />
            </FormField>
          </div>
          <FormField label="Phone *">
            <FormInput placeholder="Phone number..." />
          </FormField>
          <FormField label="Email *">
            <FormInput placeholder="Email address..." />
          </FormField>
          <FormField label="Staff Count *">
            <FormInput placeholder="Number of staff..." type="number" />
          </FormField>
          <FormField label="Number of Tables *">
            <FormInput placeholder="Number of dining tables..." type="number" />
          </FormField>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <ModernButton onClick={() => { setShowCreateModal(false); setEditingId(null); }} variant="secondary" fullWidth={true}>
              Cancel
            </ModernButton>
            <ModernButton
              onClick={() => {
                setShowCreateModal(false);
                setEditingId(null);
              }}
              variant="primary"
              fullWidth={true}
            >
              {editingId ? "Update Branch" : "Create Branch"}
            </ModernButton>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!showDeleteConfirm} onClose={() => setShowDeleteConfirm(null)} title="Delete Branch" size="sm">
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <p style={{ color: "#64748b", margin: 0 }}>
            Are you sure you want to delete this branch? This action cannot be undone.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <ModernButton onClick={() => setShowDeleteConfirm(null)} variant="secondary" fullWidth={true}>
              Cancel
            </ModernButton>
            <ModernButton
              onClick={() => {
                setBranches(branches.filter((b) => b.id !== showDeleteConfirm));
                setShowDeleteConfirm(null);
              }}
              variant="primary"
              fullWidth={true}
            >
              Delete
            </ModernButton>
          </div>
        </div>
      </Modal>
    </>
  );
}
