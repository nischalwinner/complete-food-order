"use client";
import { useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton, StatCard } from "../components/modern-ui";
import { Modal, ModernSearch } from "../components/modern-advanced";

interface Campaign {
  id: string;
  name: string;
  type: string;
  status: "active" | "scheduled" | "completed" | "paused";
  startDate: string;
  endDate: string;
  budget: string;
  spent: string;
  reach: number;
  conversions: number;
}

const demoCampaigns: Campaign[] = [
  {
    id: "1",
    name: "Spring Menu Launch",
    type: "Email Campaign",
    status: "active",
    startDate: "May 15, 2024",
    endDate: "Jun 15, 2024",
    budget: "£2,000",
    spent: "£1,240",
    reach: 5240,
    conversions: 145
  },
  {
    id: "2",
    name: "Weekend Special Promo",
    type: "SMS Campaign",
    status: "active",
    startDate: "May 20, 2024",
    endDate: "Jun 30, 2024",
    budget: "£1,500",
    spent: "£890",
    reach: 3210,
    conversions: 98
  },
  {
    id: "3",
    name: "Loyalty Program Announcement",
    type: "Social Media",
    status: "scheduled",
    startDate: "Jun 1, 2024",
    endDate: "Jun 15, 2024",
    budget: "£1,800",
    spent: "£0",
    reach: 0,
    conversions: 0
  },
  {
    id: "4",
    name: "Easter Event Campaign",
    type: "Multi-Channel",
    status: "completed",
    startDate: "Mar 1, 2024",
    endDate: "Apr 30, 2024",
    budget: "£3,500",
    spent: "£3,480",
    reach: 12840,
    conversions: 421
  }
];

export default function MarketingPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>(demoCampaigns);
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const filteredCampaigns = campaigns.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    active: campaigns.filter((c) => c.status === "active").length,
    totalBudget: campaigns.reduce((sum, c) => sum + parseFloat(c.budget.replace("£", "")), 0).toFixed(2),
    totalReach: campaigns.reduce((sum, c) => sum + c.reach, 0),
    totalConversions: campaigns.reduce((sum, c) => sum + c.conversions, 0)
  };

  return (
    <>
      <ModernHeader title="Marketing" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <PageHeader title="Marketing Campaigns" icon="📣" />

          {/* Stats Row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
            <StatCard icon="🚀" label="Active Campaigns" value={stats.active} color="orange" />
            <StatCard icon="💷" label="Total Budget" value={`£${stats.totalBudget}`} color="blue" />
            <StatCard icon="👥" label="Total Reach" value={stats.totalReach.toLocaleString()} color="green" />
            <StatCard icon="✓" label="Conversions" value={stats.totalConversions} color="purple" />
          </div>

          {/* Search and Action */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "1rem", marginBottom: "1.5rem", alignItems: "start" }}>
            <ModernSearch value={searchTerm} onChange={setSearchTerm} placeholder="Search campaigns by name or type..." />
            <ModernButton onClick={() => setShowCreateModal(true)} variant="primary">
              + New Campaign
            </ModernButton>
          </div>

          {/* Campaigns Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))", gap: "1.5rem" }}>
            {filteredCampaigns.map((campaign) => {
              const spent = parseFloat(campaign.spent.replace("£", ""));
              const budget = parseFloat(campaign.budget.replace("£", ""));
              const progress = (spent / budget) * 100;
              const roi = campaign.conversions > 0 ? ((campaign.conversions / campaign.reach) * 100).toFixed(2) : "0.00";

              return (
                <div
                  key={campaign.id}
                  style={{
                    background: "white",
                    borderRadius: "0.875rem",
                    border: "1px solid #e2e8f0",
                    padding: "1.5rem",
                    transition: "all 0.2s"
                  }}
                >
                  {/* Header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "1rem" }}>
                    <div>
                      <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>
                        {campaign.name}
                      </h3>
                      <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                        {campaign.type}
                      </p>
                    </div>
                    <div
                      style={{
                        background:
                          campaign.status === "active"
                            ? "#dcfce7"
                            : campaign.status === "scheduled"
                            ? "#fef3c7"
                            : campaign.status === "paused"
                            ? "#fee2e2"
                            : "#dbeafe",
                        color:
                          campaign.status === "active"
                            ? "#166534"
                            : campaign.status === "scheduled"
                            ? "#92400e"
                            : campaign.status === "paused"
                            ? "#991b1b"
                            : "#1e40af",
                        padding: "0.25rem 0.75rem",
                        borderRadius: "0.375rem",
                        fontSize: "0.75rem",
                        fontWeight: 600
                      }}
                    >
                      {campaign.status === "active"
                        ? "✓ Active"
                        : campaign.status === "scheduled"
                        ? "📅 Scheduled"
                        : campaign.status === "paused"
                        ? "⏸ Paused"
                        : "✓ Completed"}
                    </div>
                  </div>

                  {/* Dates */}
                  <div style={{ fontSize: "0.85rem", color: "#64748b", marginBottom: "1rem" }}>
                    {campaign.startDate} to {campaign.endDate}
                  </div>

                  {/* Budget Progress */}
                  <div style={{ marginBottom: "1rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                      <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#0f172a" }}>Budget</span>
                      <span style={{ fontSize: "0.85rem", color: "#64748b" }}>
                        {campaign.spent} / {campaign.budget}
                      </span>
                    </div>
                    <div style={{ width: "100%", height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${Math.min(progress, 100)}%`,
                          height: "100%",
                          background: progress > 100 ? "#ef4444" : "linear-gradient(90deg, #f97316 0%, #ea580c 100%)",
                          transition: "width 0.3s"
                        }}
                      />
                    </div>
                  </div>

                  {/* Metrics */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem", paddingTop: "1rem", borderTop: "1px solid #e2e8f0" }}>
                    <div>
                      <div style={{ fontSize: "0.75rem", color: "#64748b", marginBottom: "0.25rem" }}>Reach</div>
                      <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                        {(campaign.reach / 1000).toFixed(1)}K
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "0.75rem", color: "#64748b", marginBottom: "0.25rem" }}>Conversions</div>
                      <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                        {roi}%
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                    <button
                      style={{
                        background: "#f97316",
                        color: "white",
                        border: "none",
                        padding: "0.5rem",
                        borderRadius: "0.375rem",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        cursor: "pointer"
                      }}
                    >
                      Edit
                    </button>
                    <button
                      style={{
                        background: "#e2e8f0",
                        color: "#0f172a",
                        border: "none",
                        padding: "0.5rem",
                        borderRadius: "0.375rem",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        cursor: "pointer"
                      }}
                    >
                      Analytics
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Create Campaign Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create Campaign" size="md">
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <p style={{ color: "#64748b", margin: 0 }}>Create a new marketing campaign to reach your customers.</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <ModernButton onClick={() => setShowCreateModal(false)} variant="secondary" fullWidth={true}>
              Cancel
            </ModernButton>
            <ModernButton onClick={() => setShowCreateModal(false)} variant="primary" fullWidth={true}>
              Create Campaign
            </ModernButton>
          </div>
        </div>
      </Modal>
    </>
  );
}
