"use client";

import { useEffect, useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton, EmptyState, StatCard } from "../components/modern-ui";
import { Modal, ModernSearch, StatusBadge } from "../components/modern-advanced";
import { FormField, FormInput } from "../components/modern-forms";

type Staff = {
  id: string;
  name: string;
  email: string;
  role: "MANAGER" | "CHEF" | "WAITER" | "BARTENDER" | "DRIVER";
  status: "active" | "inactive";
  joinDate?: string;
};

const roleIcons: Record<Staff["role"], string> = {
  MANAGER: "👔",
  CHEF: "👨‍🍳",
  WAITER: "🧑‍💼",
  BARTENDER: "🍸",
  DRIVER: "🚗"
};

const roleColors: Record<Staff["role"], "primary" | "success" | "warning" | "danger"> = {
  MANAGER: "primary",
  CHEF: "success",
  WAITER: "warning",
  BARTENDER: "primary",
  DRIVER: "danger"
};

export default function StaffPage(): JSX.Element {
  const [staff, setStaff] = useState<Staff[]>([
    {
      id: "1",
      name: "John Manager",
      email: "john@restaurant.com",
      role: "MANAGER",
      status: "active",
      joinDate: "2025-01-15"
    },
    {
      id: "2",
      name: "Chef Maria",
      email: "maria@restaurant.com",
      role: "CHEF",
      status: "active",
      joinDate: "2025-02-10"
    },
    {
      id: "3",
      name: "Waiter Tom",
      email: "tom@restaurant.com",
      role: "WAITER",
      status: "active",
      joinDate: "2025-03-05"
    },
    {
      id: "4",
      name: "Driver Alex",
      email: "alex@restaurant.com",
      role: "DRIVER",
      status: "inactive",
      joinDate: "2024-12-20"
    }
  ]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Staff["role"] | "all">("all");

  const filteredStaff = staff.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = selectedRole === "all" || s.role === selectedRole;
    return matchesSearch && matchesRole;
  });

  const statsData = {
    total: staff.length,
    active: staff.filter((s) => s.status === "active").length,
    byRole: Object.groupBy(staff, (s) => s.role)
  };

  const roles: Staff["role"][] = ["MANAGER", "CHEF", "WAITER", "BARTENDER", "DRIVER"];

  return (
    <>
      <ModernHeader title="Staff" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          {/* Header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: "2rem"
            }}
          >
            <div>
              <h1
                style={{
                  margin: "0 0 0.5rem 0",
                  fontSize: "2rem",
                  fontWeight: 700,
                  color: "#0f172a"
                }}
              >
                👥 Staff Management
              </h1>
              <p style={{ margin: 0, color: "#64748b", fontSize: "0.95rem" }}>
                Manage your restaurant team and permissions
              </p>
            </div>
            <ModernButton variant="primary" onClick={() => setShowModal(true)}>
              + Add Staff Member
            </ModernButton>
          </div>

          {/* Stats Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "1.5rem",
              marginBottom: "2rem"
            }}
          >
            <StatCard icon="👥" label="Total Staff" value={statsData.total} color="blue" />
            <StatCard icon="✓" label="Active" value={statsData.active} color="green" />
            <StatCard
              icon="👔"
              label="Managers"
              value={statsData.byRole.MANAGER?.length || 0}
              color="orange"
            />
            <StatCard
              icon="👨‍🍳"
              label="Chefs"
              value={statsData.byRole.CHEF?.length || 0}
              color="purple"
            />
          </div>

          {/* Search and Filters */}
          <div
            style={{
              display: "flex",
              gap: "1rem",
              marginBottom: "1.5rem",
              flexWrap: "wrap"
            }}
          >
            <div style={{ flex: 1, minWidth: "250px" }}>
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  background: "white",
                  border: "1px solid #cbd5e1",
                  borderRadius: "0.625rem",
                  padding: "0 1rem"
                }}
              >
                <span style={{ color: "#94a3b8", fontSize: "1.1rem", marginRight: "0.5rem" }}>
                  🔍
                </span>
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    flex: 1,
                    border: "none",
                    outline: "none",
                    padding: "0.75rem 0",
                    fontSize: "0.9rem",
                    background: "transparent"
                  }}
                />
              </div>
            </div>

            {/* Role Filter */}
            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                overflowX: "auto",
                paddingBottom: "0.5rem"
              }}
            >
              <button
                onClick={() => setSelectedRole("all")}
                style={{
                  padding: "0.5rem 1rem",
                  background: selectedRole === "all" ? "#f97316" : "white",
                  color: selectedRole === "all" ? "white" : "#64748b",
                  border: "1px solid " + (selectedRole === "all" ? "#f97316" : "#cbd5e1"),
                  borderRadius: "0.5rem",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  whiteSpace: "nowrap",
                  transition: "all 0.2s"
                }}
              >
                All Roles
              </button>
              {roles.map((role) => (
                <button
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  style={{
                    padding: "0.5rem 1rem",
                    background: selectedRole === role ? "#f97316" : "white",
                    color: selectedRole === role ? "white" : "#64748b",
                    border: "1px solid " + (selectedRole === role ? "#f97316" : "#cbd5e1"),
                    borderRadius: "0.5rem",
                    cursor: "pointer",
                    fontWeight: 600,
                    fontSize: "0.9rem",
                    whiteSpace: "nowrap",
                    transition: "all 0.2s"
                  }}
                >
                  {roleIcons[role]} {role}
                </button>
              ))}
            </div>
          </div>

          {/* Staff List */}
          {filteredStaff.length === 0 ? (
            <EmptyState
              icon="👥"
              title="No staff members"
              description="Add your first team member"
              action={<ModernButton onClick={() => setShowModal(true)}>Add Staff Member</ModernButton>}
            />
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "1.5rem"
              }}
            >
              {filteredStaff.map((member) => (
                <div
                  key={member.id}
                  style={{
                    background: "white",
                    border: "1px solid #e2e8f0",
                    borderRadius: "0.875rem",
                    padding: "1.5rem",
                    transition: "all 0.3s",
                    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-4px)";
                    e.currentTarget.style.boxShadow = "0 8px 24px rgba(0, 0, 0, 0.1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.05)";
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem" }}>
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "0.75rem",
                        background: "#f0f4f8",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "1.5rem",
                        flexShrink: 0
                      }}
                    >
                      {roleIcons[member.role]}
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3
                        style={{
                          margin: "0 0 0.25rem 0",
                          fontSize: "1rem",
                          fontWeight: 700,
                          color: "#0f172a"
                        }}
                      >
                        {member.name}
                      </h3>
                      <p
                        style={{
                          margin: "0 0 0.75rem 0",
                          fontSize: "0.85rem",
                          color: "#94a3b8"
                        }}
                      >
                        {member.email}
                      </p>
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                        <span
                          style={{
                            background: "#f97316",
                            color: "white",
                            padding: "0.25rem 0.75rem",
                            borderRadius: "0.375rem",
                            fontSize: "0.8rem",
                            fontWeight: 600
                          }}
                        >
                          {roleIcons[member.role]} {member.role}
                        </span>
                        <StatusBadge
                          status={member.status === "active" ? "active" : "inactive"}
                          label={member.status === "active" ? "Active" : "Inactive"}
                        />
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: "1rem",
                      paddingTop: "1rem",
                      borderTop: "1px solid #e2e8f0",
                      display: "flex",
                      gap: "0.5rem"
                    }}
                  >
                    <ModernButton variant="secondary" style={{ flex: 1 }}>
                      Edit
                    </ModernButton>
                    <ModernButton variant="danger" style={{ flex: 1 }}>
                      Remove
                    </ModernButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Staff Modal */}
      <Modal
        isOpen={showModal}
        title="Add Staff Member"
        onClose={() => setShowModal(false)}
        size="md"
        footer={
          <>
            <ModernButton variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </ModernButton>
            <ModernButton variant="primary">Add Member</ModernButton>
          </>
        }
      >
        <FormField label="Full Name" required>
          <FormInput placeholder="John Doe" />
        </FormField>
        <FormField label="Email" required>
          <FormInput type="email" placeholder="john@restaurant.com" />
        </FormField>
        <FormField label="Role" required>
          <select
            style={{
              width: "100%",
              padding: "0.75rem 1rem",
              border: "1px solid #cbd5e1",
              borderRadius: "0.5rem",
              fontSize: "0.9rem",
              fontFamily: "inherit"
            }}
          >
            {roles.map((role) => (
              <option key={role} value={role}>
                {roleIcons[role]} {role}
              </option>
            ))}
          </select>
        </FormField>
      </Modal>
    </>
  );
}
