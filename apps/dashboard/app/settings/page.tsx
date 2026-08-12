"use client";

import { AppShell } from "../components/app-shell";
import { AuthGuard } from "../components/auth-guard";

const settings = [
  { name: "Auto-reconcile payments", description: "Apply successful card settlements to open checks automatically." },
  { name: "Kitchen order alerts", description: "Notify the kitchen team when prep threshold times are exceeded." },
  { name: "Loyalty rewards", description: "Award points for every reservation and repeat booking." }
];

export default function SettingsPage(): JSX.Element {
  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER"]}>
      <AppShell title="Settings" description="Configure operational preferences and workflow defaults for the brand.">
        <div style={{ display: "grid", gap: "1rem" }}>
          {settings.map((setting) => (
            <div key={setting.name} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "1rem 1.1rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
              <div>
                <div style={{ fontWeight: 700, color: "#1e293b" }}>{setting.name}</div>
                <div style={{ color: "#64748b", marginTop: "0.25rem" }}>{setting.description}</div>
              </div>
              <button type="button" style={{ border: "1px solid #cbd5e1", borderRadius: "999px", background: "#f8fafc", color: "#0f172a", padding: "0.55rem 0.9rem", fontWeight: 600, cursor: "pointer" }}>
                Enabled
              </button>
            </div>
          ))}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
