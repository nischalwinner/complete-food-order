"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState, useEffect } from "react";

interface ModernHeaderProps {
  title: string;
  showBackButton?: boolean;
  onBackClick?: () => void;
}

const menuItems = [
  { href: "/", icon: "📊", label: "Dashboard" },
  { href: "/restaurants", icon: "🏪", label: "Restaurants" },
  { href: "/branches", icon: "🏢", label: "Branches" },
  { href: "/tables", icon: "🪑", label: "Floor Plan" },
  { href: "/reservations", icon: "📅", label: "Reservations" },
  { href: "/menu", icon: "📋", label: "Menu" },
  { href: "/orders", icon: "🛒", label: "Orders" },
  { href: "/pos", icon: "💳", label: "POS" },
  { href: "/staff", icon: "👥", label: "Staff" },
  { href: "/customers", icon: "🧑", label: "Customers" },
  { href: "/kitchen", icon: "👨‍🍳", label: "Kitchen" },
  { href: "/analytics", icon: "📈", label: "Analytics" },
  { href: "/reports", icon: "📄", label: "Reports" },
  { href: "/marketing", icon: "📢", label: "Marketing" },
  { href: "/settings", icon: "⚙️", label: "Settings" }
];

export function ModernHeader({ title, showBackButton = true, onBackClick }: ModernHeaderProps): JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleBack = (): void => {
    if (onBackClick) {
      onBackClick();
    } else {
      router.back();
    }
  };

  return (
    <>
      {/* Top Navigation Bar */}
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: "64px",
          background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
          borderBottom: "1px solid #1e293b",
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          paddingLeft: "1.5rem",
          paddingRight: "1.5rem",
          zIndex: 100,
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)"
        }}
      >
        {/* Menu Toggle */}
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          style={{
            background: "none",
            border: "none",
            color: "white",
            fontSize: "1.5rem",
            cursor: "pointer",
            padding: "0.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "opacity 0.2s"
          }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.7")}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
        >
          ☰
        </button>

        {/* Back Button */}
        {showBackButton && (
          <button
            onClick={handleBack}
            style={{
              background: "rgba(255, 255, 255, 0.1)",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              color: "white",
              padding: "0.5rem 1rem",
              borderRadius: "0.375rem",
              cursor: "pointer",
              fontSize: "0.875rem",
              fontWeight: "500",
              transition: "all 0.2s"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(255, 255, 255, 0.15)";
              e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.3)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)";
              e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.2)";
            }}
          >
            ← Back
          </button>
        )}

        {/* Title */}
        <div style={{ flex: 1 }}>
          <h1 style={{ margin: 0, fontSize: "1.25rem", fontWeight: "700", color: "white" }}>{title}</h1>
        </div>

        {/* User Menu Placeholder */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            paddingLeft: "1rem",
            borderLeft: "1px solid rgba(255, 255, 255, 0.1)"
          }}
        >
          <button
            style={{
              background: "rgba(255, 255, 255, 0.1)",
              border: "none",
              color: "white",
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              cursor: "pointer",
              fontSize: "1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "background 0.2s"
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)")}
          >
            👤
          </button>
        </div>
      </header>

      {/* Sidebar Navigation Menu */}
      <nav
        style={{
          position: "fixed",
          left: 0,
          top: "64px",
          width: "280px",
          height: "calc(100vh - 64px)",
          background: "white",
          borderRight: "1px solid #e2e8f0",
          transform: isMenuOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.3s ease",
          zIndex: 99,
          overflowY: "auto",
          boxShadow: isMenuOpen ? "2px 0 8px rgba(0, 0, 0, 0.1)" : "none"
        }}
      >
        <div style={{ padding: "1.5rem" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: "700", color: "#94a3b8", textTransform: "uppercase", marginBottom: "1rem", letterSpacing: "0.05em" }}>
            Menu
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {menuItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem 1rem",
                    borderRadius: "0.5rem",
                    background: isActive ? "#f97316" : "transparent",
                    color: isActive ? "white" : "#1e293b",
                    textDecoration: "none",
                    fontSize: "0.875rem",
                    fontWeight: isActive ? "600" : "500",
                    transition: "all 0.2s",
                    cursor: "pointer"
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = "#f1f5f9";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = "transparent";
                    }
                  }}
                >
                  <span style={{ fontSize: "1.25rem" }}>{item.icon}</span>
                  <span>{item.label}</span>
                </a>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Overlay for mobile menu */}
      {isMenuOpen && mounted && (
        <div
          onClick={() => setIsMenuOpen(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.5)",
            zIndex: 98
          }}
        />
      )}
    </>
  );
}
