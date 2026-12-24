"use client";
import { useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton, StatCard } from "../components/modern-ui";
import { ModernTable, FormField, FormInput } from "../components/modern-forms";
import { Modal, ModernSearch, StatusBadge, FilterBadge } from "../components/modern-advanced";

interface Reservation {
  id: string;
  refNum: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  party: number;
  date: string;
  time: string;
  table: string;
  status: "confirmed" | "pending" | "cancelled" | "checked-in" | "completed";
  notes: string;
}

const demoReservations: Reservation[] = [
  {
    id: "1",
    refNum: "#RES001",
    guestName: "Smith Family",
    guestEmail: "smith@email.com",
    guestPhone: "+1-555-0101",
    party: 4,
    date: "May 30, 2024",
    time: "6:30 PM",
    table: "T2",
    status: "confirmed",
    notes: "Celebration dinner"
  },
  {
    id: "2",
    refNum: "#RES002",
    guestName: "Johnson Party",
    guestEmail: "johnson@email.com",
    guestPhone: "+1-555-0102",
    party: 6,
    date: "May 30, 2024",
    time: "7:15 PM",
    table: "T5",
    status: "pending",
    notes: ""
  },
  {
    id: "3",
    refNum: "#RES003",
    guestName: "Williams Group",
    guestEmail: "williams@email.com",
    guestPhone: "+1-555-0103",
    party: 2,
    date: "May 30, 2024",
    time: "8:00 PM",
    table: "T1",
    status: "checked-in",
    notes: ""
  },
  {
    id: "4",
    refNum: "#RES004",
    guestName: "Brown Celebration",
    guestEmail: "brown@email.com",
    guestPhone: "+1-555-0104",
    party: 8,
    date: "May 31, 2024",
    time: "7:30 PM",
    table: "T7-T8",
    status: "confirmed",
    notes: "Anniversary dinner - special setup needed"
  },
  {
    id: "5",
    refNum: "#RES005",
    guestName: "Davis Party",
    guestEmail: "davis@email.com",
    guestPhone: "+1-555-0105",
    party: 5,
    date: "May 31, 2024",
    time: "6:00 PM",
    table: "T3",
    status: "confirmed",
    notes: ""
  }
];

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>(demoReservations);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const filteredReservations = reservations.filter((res) => {
    const matchesSearch =
      res.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      res.refNum.toLowerCase().includes(searchTerm.toLowerCase()) ||
      res.guestEmail.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter = !filterStatus || res.status === filterStatus;

    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: reservations.length,
    confirmed: reservations.filter((r) => r.status === "confirmed").length,
    pending: reservations.filter((r) => r.status === "pending").length,
    checkedIn: reservations.filter((r) => r.status === "checked-in").length
  };

  return (
    <>
      <ModernHeader title="Reservations" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <PageHeader title="Reservations" icon="📅" />

          {/* Stats Row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
            <StatCard icon="📅" label="Total Reservations" value={stats.total} color="orange" />
            <StatCard icon="✓" label="Confirmed" value={stats.confirmed} color="green" />
            <StatCard icon="⏳" label="Pending" value={stats.pending} color="amber" />
            <StatCard icon="👤" label="Checked In" value={stats.checkedIn} color="blue" />
          </div>

          {/* Search and Filters */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "1rem", marginBottom: "1.5rem", alignItems: "start" }}>
            <ModernSearch value={searchTerm} onChange={setSearchTerm} placeholder="Search by guest name, email, or reference #..." />

            <ModernButton onClick={() => setShowCreateModal(true)} variant="primary">
              + New Reservation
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
            {(["confirmed", "pending", "checked-in"] as Reservation["status"][]).map((status) => (
              <FilterBadge
                key={status}
                label={status.charAt(0).toUpperCase() + status.slice(1)}
                active={filterStatus === status}
                onClick={() => setFilterStatus(filterStatus === status ? null : status)}
                variant={filterStatus === status ? "primary" : "default"}
              />
            ))}
          </div>

          {/* Reservations Table */}
          {filteredReservations.length > 0 ? (
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                  <tr>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Reference
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Guest Name
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Email
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Party
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Date & Time
                    </th>
                    <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                      Table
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
                  {filteredReservations.map((res, idx) => (
                    <tr
                      key={res.id}
                      style={{
                        borderTop: "1px solid #e2e8f0",
                        background: idx % 2 === 0 ? "#f8fafc" : "white",
                        transition: "all 0.2s ease"
                      }}
                    >
                      <td style={{ padding: "1rem", color: "#1e293b", fontWeight: 700, fontSize: "0.9rem" }}>
                        {res.refNum}
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        {res.guestName}
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        {res.guestEmail}
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        <span style={{ background: "#fef3c7", color: "#92400e", padding: "0.25rem 0.75rem", borderRadius: "0.375rem", fontWeight: 600 }}>
                          {res.party} {res.party === 1 ? "person" : "people"}
                        </span>
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        {res.date} @ {res.time}
                      </td>
                      <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                        <span style={{ background: "#f3e8ff", color: "#7c3aed", padding: "0.25rem 0.75rem", borderRadius: "0.375rem", fontWeight: 600 }}>
                          {res.table}
                        </span>
                      </td>
                      <td style={{ padding: "1rem" }}>
                        <StatusBadge status={res.status.replace("-", "_")} />
                      </td>
                      <td style={{ padding: "1rem", textAlign: "center" }}>
                        <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center" }}>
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
                            Edit
                          </button>
                          <button
                            style={{
                              background: "#ef4444",
                              color: "white",
                              border: "none",
                              padding: "0.4rem 0.8rem",
                              borderRadius: "0.375rem",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              cursor: "pointer"
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "3rem", background: "white", borderRadius: "0.875rem", border: "2px dashed #e2e8f0" }}>
              <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📭</div>
              <h3 style={{ fontSize: "1.125rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.5rem" }}>
                No reservations found
              </h3>
              <p style={{ color: "#64748b", marginBottom: "1.5rem" }}>
                {searchTerm ? "Try adjusting your search terms" : "Create your first reservation to get started"}
              </p>
              <ModernButton onClick={() => setShowCreateModal(true)} variant="primary">
                Create Reservation
              </ModernButton>
            </div>
          )}
        </div>
      </div>

      {/* Create Reservation Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create New Reservation" size="md">
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <FormField label="Guest Name *">
            <FormInput placeholder="Enter guest name..." />
          </FormField>
          <FormField label="Email *">
            <FormInput placeholder="Enter email address..." />
          </FormField>
          <FormField label="Phone *">
            <FormInput placeholder="Enter phone number..." />
          </FormField>
          <FormField label="Party Size *">
            <FormInput placeholder="Number of guests..." />
          </FormField>
          <FormField label="Date *">
            <FormInput type="date" />
          </FormField>
          <FormField label="Time *">
            <FormInput type="time" />
          </FormField>
          <FormField label="Table (Optional)">
            <FormInput placeholder="Assign table..." />
          </FormField>
          <FormField label="Special Requests">
            <FormInput placeholder="Any dietary restrictions or requests..." multiline={true} />
          </FormField>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <ModernButton onClick={() => setShowCreateModal(false)} variant="secondary" fullWidth={true}>
              Cancel
            </ModernButton>
            <ModernButton
              onClick={() => {
                setShowCreateModal(false);
              }}
              variant="primary"
              fullWidth={true}
            >
              Create Reservation
            </ModernButton>
          </div>
        </div>
      </Modal>
    </>
  );
}
