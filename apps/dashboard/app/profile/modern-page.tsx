"use client";
import { useState } from "react";
import { ModernHeader } from "../components/modern-header";
import { PageHeader, ModernButton } from "../components/modern-ui";
import { FormField, FormInput } from "../components/modern-forms";

export default function ProfilePage() {
  const [userProfile, setUserProfile] = useState({
    name: "John Manager",
    email: "john@restaurant.com",
    phone: "+1-555-0001",
    role: "Restaurant Manager",
    department: "Management",
    joinDate: "January 15, 2023",
    status: "Active",
    avatar: "👤"
  });

  const [isEditing, setIsEditing] = useState(false);

  return (
    <>
      <ModernHeader title="Profile" />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "800px", margin: "0 auto" }}>
          <PageHeader title="Profile" icon="👤" />

          {/* Profile Header */}
          <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "2rem", marginBottom: "2rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "2rem", marginBottom: "2rem" }}>
              <div
                style={{
                  width: "120px",
                  height: "120px",
                  background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
                  borderRadius: "999px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "3rem"
                }}
              >
                {userProfile.avatar}
              </div>
              <div style={{ flex: 1 }}>
                <h1 style={{ margin: "0 0 0.5rem 0", fontSize: "1.5rem", fontWeight: 700, color: "#0f172a" }}>
                  {userProfile.name}
                </h1>
                <p style={{ margin: "0 0 0.5rem 0", fontSize: "1rem", color: "#64748b" }}>
                  {userProfile.role} • {userProfile.department}
                </p>
                <div style={{ display: "flex", gap: "1rem", fontSize: "0.9rem" }}>
                  <span style={{ background: "#dcfce7", color: "#166534", padding: "0.25rem 0.75rem", borderRadius: "0.375rem", fontWeight: 600 }}>
                    ✓ {userProfile.status}
                  </span>
                  <span style={{ color: "#64748b" }}>
                    Joined {userProfile.joinDate}
                  </span>
                </div>
              </div>
              <ModernButton onClick={() => setIsEditing(!isEditing)} variant={isEditing ? "secondary" : "primary"}>
                {isEditing ? "Cancel" : "Edit Profile"}
              </ModernButton>
            </div>
          </div>

          {/* Profile Information */}
          <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "2rem" }}>
            <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
              Personal Information
            </h2>

            {isEditing ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                <FormField label="Full Name *">
                  <FormInput
                    value={userProfile.name}
                    onChange={(e) => setUserProfile({ ...userProfile, name: (e.target as any).value })}
                  />
                </FormField>
                <FormField label="Email Address *">
                  <FormInput
                    value={userProfile.email}
                    onChange={(e) => setUserProfile({ ...userProfile, email: (e.target as any).value })}
                  />
                </FormField>
                <FormField label="Phone Number *">
                  <FormInput
                    value={userProfile.phone}
                    onChange={(e) => setUserProfile({ ...userProfile, phone: (e.target as any).value })}
                  />
                </FormField>
                <FormField label="Role *">
                  <FormInput
                    value={userProfile.role}
                    onChange={(e) => setUserProfile({ ...userProfile, role: (e.target as any).value })}
                  />
                </FormField>
                <FormField label="Department *">
                  <FormInput
                    value={userProfile.department}
                    onChange={(e) => setUserProfile({ ...userProfile, department: (e.target as any).value })}
                  />
                </FormField>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1rem" }}>
                  <ModernButton onClick={() => setIsEditing(false)} variant="secondary" fullWidth={true}>
                    Cancel
                  </ModernButton>
                  <ModernButton
                    onClick={() => {
                      setIsEditing(false);
                    }}
                    variant="primary"
                    fullWidth={true}
                  >
                    Save Changes
                  </ModernButton>
                </div>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem" }}>
                <div>
                  <div style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600, marginBottom: "0.5rem" }}>
                    Full Name
                  </div>
                  <div style={{ fontSize: "1rem", color: "#0f172a", fontWeight: 500 }}>
                    {userProfile.name}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600, marginBottom: "0.5rem" }}>
                    Email Address
                  </div>
                  <div style={{ fontSize: "1rem", color: "#0f172a", fontWeight: 500 }}>
                    {userProfile.email}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600, marginBottom: "0.5rem" }}>
                    Phone Number
                  </div>
                  <div style={{ fontSize: "1rem", color: "#0f172a", fontWeight: 500 }}>
                    {userProfile.phone}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600, marginBottom: "0.5rem" }}>
                    Role
                  </div>
                  <div style={{ fontSize: "1rem", color: "#0f172a", fontWeight: 500 }}>
                    {userProfile.role}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600, marginBottom: "0.5rem" }}>
                    Department
                  </div>
                  <div style={{ fontSize: "1rem", color: "#0f172a", fontWeight: 500 }}>
                    {userProfile.department}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600, marginBottom: "0.5rem" }}>
                    Joined Date
                  </div>
                  <div style={{ fontSize: "1rem", color: "#0f172a", fontWeight: 500 }}>
                    {userProfile.joinDate}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Activity */}
          {!isEditing && (
            <div style={{ background: "white", borderRadius: "0.875rem", border: "1px solid #e2e8f0", padding: "2rem", marginTop: "2rem" }}>
              <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
                Recent Activity
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {[
                  { action: "Logged in to dashboard", time: "Today at 9:30 AM" },
                  { action: "Updated restaurant settings", time: "Yesterday at 2:45 PM" },
                  { action: "Created 5 new menu items", time: "2 days ago" },
                  { action: "Processed 24 orders", time: "3 days ago" },
                  { action: "Added new staff member", time: "1 week ago" }
                ].map((activity, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingBottom: "1rem",
                      borderBottom: idx < 4 ? "1px solid #e2e8f0" : "none"
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: "#0f172a" }}>
                        {activity.action}
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#64748b", marginTop: "0.25rem" }}>
                        {activity.time}
                      </div>
                    </div>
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
