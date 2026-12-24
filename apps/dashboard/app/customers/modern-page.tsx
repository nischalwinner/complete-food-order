"use client";
import { useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton, StatCard } from "../components/modern-ui";
import { ModernTable, FormField, FormInput } from "../components/modern-forms";
import { Modal, ModernSearch, FilterBadge } from "../components/modern-advanced";

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalOrders: number;
  totalSpent: string;
  lastVisit: string;
  status: "active" | "inactive" | "vip";
  joinDate: string;
}

const demoCustomers: Customer[] = [
  {
    id: "1",
    name: "John Smith",
    email: "john.smith@email.com",
    phone: "+1-555-0101",
    totalOrders: 12,
    totalSpent: "£845.30",
    lastVisit: "May 28, 2024",
    status: "vip",
    joinDate: "Jan 15, 2023"
  },
  {
    id: "2",
    name: "Sarah Johnson",
    email: "sarah.j@email.com",
    phone: "+1-555-0102",
    totalOrders: 8,
    totalSpent: "£562.40",
    lastVisit: "May 29, 2024",
    status: "active",
    joinDate: "Mar 22, 2023"
  },
  {
    id: "3",
    name: "Michael Chen",
    email: "m.chen@email.com",
    phone: "+1-555-0103",
    totalOrders: 5,
    totalSpent: "£340.20",
    lastVisit: "May 15, 2024",
    status: "active",
    joinDate: "Sep 10, 2023"
  },
  {
    id: "4",
    name: "Emily Davis",
    email: "emily.d@email.com",
    phone: "+1-555-0104",
    totalOrders: 3,
    totalSpent: "£218.50",
    lastVisit: "May 8, 2024",
    status: "inactive",
    joinDate: "Nov 5, 2023"
  },
  {
    id: "5",
    name: "Robert Wilson",
    email: "r.wilson@email.com",
    phone: "+1-555-0105",
    totalOrders: 15,
    totalSpent: "£1,240.80",
    lastVisit: "May 30, 2024",
    status: "vip",
    joinDate: "Feb 1, 2023"
  }
];

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>(demoCustomers);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const filteredCustomers = customers.filter((customer) => {
    const matchesSearch =
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.phone.includes(searchTerm);

    const matchesFilter = !filterStatus || customer.status === filterStatus;

    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: customers.length,
    active: customers.filter((c) => c.status === "active").length,
    vip: customers.filter((c) => c.status === "vip").length,
    totalRevenue: customers
      .reduce((sum, c) => sum + parseFloat(c.totalSpent.replace("£", "")), 0)
      .toFixed(2)
  };

  return (
    <>
      <ModernHeader title="Customers" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <PageHeader title="Customers" icon="👥" />

          {/* Stats Row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
            <StatCard icon="👥" label="Total Customers" value={stats.total} color="orange" />
            <StatCard icon="✓" label="Active" value={stats.active} color="green" />
            <StatCard icon="⭐" label="VIP Members" value={stats.vip} color="purple" />
            <StatCard icon="💷" label="Total Revenue" value={`£${stats.totalRevenue}`} color="blue" />
          </div>

          {/* Search and Action */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "1rem", marginBottom: "1.5rem", alignItems: "start" }}>
            <ModernSearch value={searchTerm} onChange={setSearchTerm} placeholder="Search by name, email, or phone..." />
            <ModernButton onClick={() => setShowCreateModal(true)} variant="primary">
              + Add Customer
            </ModernButton>
          </div>

          {/* Filter Badges */}
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
            <FilterBadge
              label="All"
              active={!filterStatus}
              onClick={() => setFilterStatus(null)}
              variant={filterStatus === null ? "primary" : "default"}
            />
            {(["active", "vip", "inactive"] as Customer["status"][]).map((status) => (
              <FilterBadge
                key={status}
                label={status === "vip" ? "VIP" : status.charAt(0).toUpperCase() + status.slice(1)}
                active={filterStatus === status}
                onClick={() => setFilterStatus(filterStatus === status ? null : status)}
                variant={filterStatus === status ? "primary" : "default"}
              />
            ))}
          </div>

          {/* Customers Table */}
          {filteredCustomers.length > 0 ? (
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                  <tr>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Name
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Email
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Phone
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Total Orders
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Total Spent
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Last Visit
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Status
                    </th>
                    <th style={{ textAlign: "center", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer, idx) => (
                    <tr
                      key={customer.id}
                      style={{
                        borderTop: "1px solid #e2e8f0",
                        background: idx % 2 === 0 ? "#f8fafc" : "white"
                      }}
                    >
                      <td style={{ padding: "1rem", color: "#1e293b", fontWeight: 700, fontSize: "0.9rem" }}>
                        {customer.name}
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        {customer.email}
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        {customer.phone}
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        <span style={{ background: "#fef3c7", color: "#92400e", padding: "0.25rem 0.75rem", borderRadius: "0.375rem", fontWeight: 600 }}>
                          {customer.totalOrders}
                        </span>
                      </td>
                      <td style={{ padding: "1rem", color: "#1e293b", fontWeight: 700, fontSize: "0.9rem" }}>
                        {customer.totalSpent}
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        {customer.lastVisit}
                      </td>
                      <td style={{ padding: "1rem" }}>
                        <span
                          style={{
                            background: customer.status === "vip" ? "#fef3c7" : customer.status === "active" ? "#dcfce7" : "#fee2e2",
                            color: customer.status === "vip" ? "#92400e" : customer.status === "active" ? "#166534" : "#991b1b",
                            padding: "0.25rem 0.75rem",
                            borderRadius: "0.375rem",
                            fontSize: "0.75rem",
                            fontWeight: 600
                          }}
                        >
                          {customer.status === "vip" ? "⭐ VIP" : customer.status === "active" ? "✓ Active" : "⊘ Inactive"}
                        </span>
                      </td>
                      <td style={{ padding: "1rem", textAlign: "center" }}>
                        <button
                          style={{
                            background: "#f97316",
                            color: "white",
                            border: "none",
                            padding: "0.4rem 0.8rem",
                            borderRadius: "0.375rem",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            cursor: "pointer"
                          }}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "3rem", background: "white", borderRadius: "0.875rem", border: "2px dashed #e2e8f0" }}>
              <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>👥</div>
              <h3 style={{ fontSize: "1.125rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.5rem" }}>
                No customers found
              </h3>
              <p style={{ color: "#64748b", marginBottom: "1.5rem" }}>
                {searchTerm ? "Try adjusting your search terms" : "Start managing your customers"}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add Customer Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Add Customer" size="md">
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <FormField label="Full Name *">
            <FormInput placeholder="Enter customer name..." />
          </FormField>
          <FormField label="Email *">
            <FormInput placeholder="Enter email address..." />
          </FormField>
          <FormField label="Phone *">
            <FormInput placeholder="Enter phone number..." />
          </FormField>
          <FormField label="Status *">
            <FormInput placeholder="Select status..." />
          </FormField>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <ModernButton onClick={() => setShowCreateModal(false)} variant="secondary" fullWidth={true}>
              Cancel
            </ModernButton>
            <ModernButton onClick={() => setShowCreateModal(false)} variant="primary" fullWidth={true}>
              Add Customer
            </ModernButton>
          </div>
        </div>
      </Modal>
    </>
  );
}
