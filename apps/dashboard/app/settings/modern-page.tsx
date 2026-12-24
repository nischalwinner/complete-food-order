"use client";
import { useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton } from "../components/modern-ui";
import { FormField, FormInput } from "../components/modern-forms";

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    restaurantName: "Main Restaurant",
    email: "contact@restaurant.com",
    phone: "+1-555-0000",
    timezone: "America/New_York",
    currency: "USD",
    language: "English",
    autoBackup: true,
    emailNotifications: true,
    smsNotifications: false
  });

  const [activeTab, setActiveTab] = useState("general");

  return (
    <>
      <ModernHeader title="Settings" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <PageHeader title="Settings" icon="⚙️" />

          {/* Tab Navigation */}
          <div style={{ display: "flex", gap: "1rem", marginBottom: "2rem", borderBottom: "2px solid #e2e8f0", flexWrap: "wrap" }}>
            {[
              { id: "general", label: "General" },
              { id: "business", label: "Business" },
              { id: "notifications", label: "Notifications" },
              { id: "security", label: "Security" },
              { id: "integrations", label: "Integrations" }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: "transparent",
                  border: "none",
                  paddingBottom: "1rem",
                  marginBottom: "-2px",
                  fontSize: "1rem",
                  fontWeight: activeTab === tab.id ? 700 : 500,
                  color: activeTab === tab.id ? "#f97316" : "#64748b",
                  borderBottom: activeTab === tab.id ? "2px solid #f97316" : "none",
                  cursor: "pointer",
                  transition: "all 0.2s"
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* General Settings */}
          {activeTab === "general" && (
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "2rem", maxWidth: "600px" }}>
              <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                General Settings
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                <FormField label="Restaurant Name *">
                  <FormInput value={settings.restaurantName} onChange={(e) => setSettings({ ...settings, restaurantName: (e.target as any).value })} />
                </FormField>
                <FormField label="Email Address *">
                  <FormInput value={settings.email} onChange={(e) => setSettings({ ...settings, email: (e.target as any).value })} />
                </FormField>
                <FormField label="Phone Number *">
                  <FormInput value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: (e.target as any).value })} />
                </FormField>
                <FormField label="Timezone *">
                  <FormInput value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: (e.target as any).value })} />
                </FormField>
                <FormField label="Currency *">
                  <FormInput value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: (e.target as any).value })} />
                </FormField>
                <FormField label="Language *">
                  <FormInput value={settings.language} onChange={(e) => setSettings({ ...settings, language: (e.target as any).value })} />
                </FormField>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1rem" }}>
                  <ModernButton variant="secondary" fullWidth={true}>
                    Cancel
                  </ModernButton>
                  <ModernButton variant="primary" fullWidth={true}>
                    Save Changes
                  </ModernButton>
                </div>
              </div>
            </div>
          )}

          {/* Business Settings */}
          {activeTab === "business" && (
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "2rem", maxWidth: "600px" }}>
              <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                Business Information
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                <FormField label="Business Address">
                  <FormInput placeholder="Street address..." />
                </FormField>
                <FormField label="City">
                  <FormInput placeholder="City..." />
                </FormField>
                <FormField label="Operating Hours">
                  <FormInput placeholder="e.g., 11 AM - 10 PM..." />
                </FormField>
                <FormField label="Tax ID">
                  <FormInput placeholder="Enter tax ID..." />
                </FormField>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1rem" }}>
                  <ModernButton variant="secondary" fullWidth={true}>
                    Cancel
                  </ModernButton>
                  <ModernButton variant="primary" fullWidth={true}>
                    Save Changes
                  </ModernButton>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Settings */}
          {activeTab === "notifications" && (
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "2rem", maxWidth: "600px" }}>
              <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                Notification Preferences
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "1rem",
                    background: "#f8fafc",
                    borderRadius: "0.5rem"
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>Email Notifications</div>
                    <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem", color: "#64748b" }}>
                      Receive email updates about orders and reservations
                    </p>
                  </div>
                  <input type="checkbox" checked={settings.emailNotifications} style={{ width: "20px", height: "20px", cursor: "pointer" }} />
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "1rem",
                    background: "#f8fafc",
                    borderRadius: "0.5rem"
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>SMS Notifications</div>
                    <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem", color: "#64748b" }}>
                      Get instant SMS alerts for urgent matters
                    </p>
                  </div>
                  <input type="checkbox" checked={settings.smsNotifications} style={{ width: "20px", height: "20px", cursor: "pointer" }} />
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "1rem",
                    background: "#f8fafc",
                    borderRadius: "0.5rem"
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>Auto Backup</div>
                    <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.85rem", color: "#64748b" }}>
                      Automatically backup your data daily
                    </p>
                  </div>
                  <input type="checkbox" checked={settings.autoBackup} style={{ width: "20px", height: "20px", cursor: "pointer" }} />
                </div>
                <ModernButton variant="primary" fullWidth={true} style={{ marginTop: "1rem" }}>
                  Save Preferences
                </ModernButton>
              </div>
            </div>
          )}

          {/* Security Settings */}
          {activeTab === "security" && (
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "2rem", maxWidth: "600px" }}>
              <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                Security Settings
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                <FormField label="Current Password *">
                  <FormInput type="password" placeholder="Enter current password..." />
                </FormField>
                <FormField label="New Password *">
                  <FormInput type="password" placeholder="Enter new password..." />
                </FormField>
                <FormField label="Confirm Password *">
                  <FormInput type="password" placeholder="Confirm new password..." />
                </FormField>
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "0.5rem", padding: "1rem" }}>
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#15803d" }}>
                    ✓ Two-factor authentication is enabled. Your account is secure.
                  </p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <ModernButton variant="secondary" fullWidth={true}>
                    Cancel
                  </ModernButton>
                  <ModernButton variant="primary" fullWidth={true}>
                    Change Password
                  </ModernButton>
                </div>
              </div>
            </div>
          )}

          {/* Integrations */}
          {activeTab === "integrations" && (
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "2rem" }}>
              <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                Integrations
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.5rem" }}>
                {[
                  { name: "Stripe", description: "Payment processing", status: "connected", icon: "💳" },
                  { name: "Google Calendar", description: "Sync reservations", status: "not-connected", icon: "📅" },
                  { name: "Slack", description: "Get notifications", status: "connected", icon: "💬" },
                  { name: "WhatsApp", description: "Customer messages", status: "not-connected", icon: "📱" }
                ].map((integration) => (
                  <div key={integration.name} style={{ border: "1px solid #e2e8f0", borderRadius: "0.75rem", padding: "1.5rem" }}>
                    <div style={{ display: "flex", alignItems: "start", justifyContent: "space-between", marginBottom: "1rem" }}>
                      <div>
                        <div style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>
                          {integration.icon}
                        </div>
                        <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1rem", fontWeight: 700, color: "#0f172a" }}>
                          {integration.name}
                        </h3>
                        <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                          {integration.description}
                        </p>
                      </div>
                      <span
                        style={{
                          background: integration.status === "connected" ? "#dcfce7" : "#fee2e2",
                          color: integration.status === "connected" ? "#166534" : "#991b1b",
                          padding: "0.25rem 0.75rem",
                          borderRadius: "0.375rem",
                          fontSize: "0.75rem",
                          fontWeight: 600
                        }}
                      >
                        {integration.status === "connected" ? "✓ Connected" : "Not Connected"}
                      </span>
                    </div>
                    <ModernButton fullWidth={true} variant={integration.status === "connected" ? "secondary" : "primary"}>
                      {integration.status === "connected" ? "Disconnect" : "Connect"}
                    </ModernButton>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
