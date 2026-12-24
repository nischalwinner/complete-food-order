"use client";
import { useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton, StatCard } from "../components/modern-ui";
import { ModernTable, FormField, FormInput } from "../components/modern-forms";
import { FilterBadge } from "../components/modern-advanced";

interface Report {
  id: string;
  name: string;
  type: string;
  createdDate: string;
  period: string;
  status: "completed" | "processing" | "pending";
}

const demoReports: Report[] = [
  { id: "1", name: "Weekly Sales Summary", type: "Sales", createdDate: "May 30, 2024", period: "May 20-26, 2024", status: "completed" },
  { id: "2", name: "Monthly Revenue Report", type: "Financial", createdDate: "May 29, 2024", period: "May 1-31, 2024", status: "completed" },
  { id: "3", name: "Staff Performance Analysis", type: "HR", createdDate: "May 28, 2024", period: "May 2024", status: "completed" },
  { id: "4", name: "Customer Satisfaction Survey", type: "Analytics", createdDate: "May 27, 2024", period: "May 2024", status: "processing" }
];

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>(demoReports);
  const [filterType, setFilterType] = useState<string | null>(null);

  const filteredReports = filterType
    ? reports.filter((r) => r.type === filterType)
    : reports;

  const stats = {
    total: reports.length,
    completed: reports.filter((r) => r.status === "completed").length,
    processing: reports.filter((r) => r.status === "processing").length
  };

  return (
    <>
      <ModernHeader title="Reports" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <PageHeader title="Reports" icon="📄" />

          {/* Stats Row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
            <StatCard icon="📋" label="Total Reports" value={stats.total} color="orange" />
            <StatCard icon="✓" label="Completed" value={stats.completed} color="green" />
            <StatCard icon="⏳" label="Processing" value={stats.processing} color="amber" />
            <ModernButton variant="primary" style={{ padding: "0", height: "auto" }}>
              <div style={{ padding: "1rem", textAlign: "center", fontSize: "0.9rem", fontWeight: 700 }}>
                + Generate Report
              </div>
            </ModernButton>
          </div>

          {/* Filter Badges */}
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
            <FilterBadge
              label="All"
              active={!filterType}
              onClick={() => setFilterType(null)}
              variant={filterType === null ? "primary" : "default"}
            />
            {["Sales", "Financial", "HR", "Analytics"].map((type) => (
              <FilterBadge
                key={type}
                label={type}
                active={filterType === type}
                onClick={() => setFilterType(filterType === type ? null : type)}
                variant={filterType === type ? "primary" : "default"}
              />
            ))}
          </div>

          {/* Reports Table */}
          <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                <tr>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Report Name
                  </th>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Type
                  </th>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Period
                  </th>
                  <th style={{ textAlign: "left", padding: "1rem", color: "#334155", fontWeight: 600, fontSize: "0.875rem" }}>
                    Created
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
                {filteredReports.map((report, idx) => (
                  <tr key={report.id} style={{ borderTop: "1px solid #e2e8f0", background: idx % 2 === 0 ? "#f8fafc" : "white" }}>
                    <td style={{ padding: "1rem", color: "#1e293b", fontWeight: 700, fontSize: "0.9rem" }}>
                      {report.name}
                    </td>
                    <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                      <span style={{ background: "#fef3c7", color: "#92400e", padding: "0.25rem 0.75rem", borderRadius: "0.375rem", fontWeight: 600 }}>
                        {report.type}
                      </span>
                    </td>
                    <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                      {report.period}
                    </td>
                    <td style={{ padding: "1rem", color: "#334155", fontSize: "0.9rem" }}>
                      {report.createdDate}
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <span
                        style={{
                          background: report.status === "completed" ? "#dcfce7" : "#fef3c7",
                          color: report.status === "completed" ? "#166534" : "#92400e",
                          padding: "0.25rem 0.75rem",
                          borderRadius: "0.375rem",
                          fontSize: "0.75rem",
                          fontWeight: 600
                        }}
                      >
                        {report.status === "completed" ? "✓ Completed" : "⏳ Processing"}
                      </span>
                    </td>
                    <td style={{ padding: "1rem", textAlign: "center" }}>
                      <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center" }}>
                        <button style={{ background: "#f97316", color: "white", border: "none", padding: "0.4rem 0.8rem", borderRadius: "0.375rem", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer" }}>
                          View
                        </button>
                        <button style={{ background: "#3b82f6", color: "white", border: "none", padding: "0.4rem 0.8rem", borderRadius: "0.375rem", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer" }}>
                          PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
