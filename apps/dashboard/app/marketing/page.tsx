"use client";

import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";

const campaigns = [
  { name: "Weekend brunch boost", audience: "Local diners", channel: "Email", status: "Running", conversion: "4.8%" },
  { name: "Chef’s table launch", audience: "VIP guests", channel: "SMS", status: "Scheduled", conversion: "6.3%" },
  { name: "Happy hour push", audience: "After-work crowd", channel: "Social", status: "Draft", conversion: "3.4%" }
];

const statusColors: Record<string, string> = {
  Running: "#10b981",
  Scheduled: "#3b82f6",
  Draft: "#f59e0b"
};

export default function MarketingPage(): JSX.Element {
  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER"]}>
      <AppShell title="Marketing" description="Plan campaigns, target the right guests, and track early performance signals.">
        <div style={{ display: "grid", gap: "1rem" }}>
          {campaigns.map((campaign) => (
            <div key={campaign.name} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", marginBottom: "0.75rem" }}>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#1e293b" }}>{campaign.name}</div>
                <span style={{ background: `${statusColors[campaign.status]}20`, color: statusColors[campaign.status], borderRadius: "999px", padding: "0.3rem 0.6rem", fontSize: "0.75rem", fontWeight: 700 }}>
                  {campaign.status}
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.75rem", color: "#334155" }}>
                <div><strong>Audience:</strong> {campaign.audience}</div>
                <div><strong>Channel:</strong> {campaign.channel}</div>
                <div><strong>Conversion:</strong> {campaign.conversion}</div>
              </div>
            </div>
          ))}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
