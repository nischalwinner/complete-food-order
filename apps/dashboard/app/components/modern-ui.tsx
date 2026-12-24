"use client";

import React from "react";

interface StatCardProps {
  icon: string;
  label: string;
  value: string | number;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  color?: "blue" | "green" | "orange" | "purple" | "red" | "amber";
}

const colorSchemes: { [key: string]: { bg: string; icon: string; border: string } } = {
  blue: { bg: "#eff6ff", icon: "#3b82f6", border: "#bfdbfe" },
  green: { bg: "#f0fdf4", icon: "#22c55e", border: "#bbf7d0" },
  orange: { bg: "#fffbeb", icon: "#f97316", border: "#fcdca1" },
  purple: { bg: "#faf5ff", icon: "#a855f7", border: "#e9d5ff" },
  red: { bg: "#fef2f2", icon: "#ef4444", border: "#fecaca" },
  amber: { bg: "#fffbeb", icon: "#f59e0b", border: "#fde68a" }
};

export function StatCard({ icon, label, value, trend, trendValue, color = "blue" }: StatCardProps): JSX.Element {
  const scheme = colorSchemes[color] ?? colorSchemes.blue!;

  return (
    <div
      style={{
        background: "white",
        border: `2px solid ${scheme.border}`,
        borderRadius: "0.875rem",
        padding: "1.5rem",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        transition: "all 0.3s",
        cursor: "pointer"
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = "0 8px 24px rgba(0, 0, 0, 0.08)";
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.borderColor = scheme.icon;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = "none";
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.borderColor = scheme.border;
      }}
    >
      <div>
        <div style={{ fontSize: "0.875rem", color: "#64748b", fontWeight: "500", marginBottom: "0.5rem" }}>
          {label}
        </div>
        <div style={{ fontSize: "2rem", fontWeight: "700", color: "#0f172a", marginBottom: "0.75rem" }}>
          {value}
        </div>
        {trend && trendValue && (
          <div
            style={{
              fontSize: "0.75rem",
              fontWeight: "600",
              color: trend === "up" ? "#22c55e" : trend === "down" ? "#ef4444" : "#64748b",
              display: "flex",
              alignItems: "center",
              gap: "0.25rem"
            }}
          >
            {trend === "up" ? "↑" : trend === "down" ? "↓" : "→"} {trendValue}
          </div>
        )}
      </div>
      <div
        style={{
          background: scheme.bg,
          border: `2px solid ${scheme.icon}`,
          borderRadius: "0.75rem",
          padding: "0.875rem",
          fontSize: "1.75rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "60px",
          height: "60px"
        }}
      >
        {icon}
      </div>
    </div>
  );
}

interface ModernCardProps {
  children: React.ReactNode;
  title?: string;
  icon?: string;
  className?: string;
  onClick?: () => void;
  interactive?: boolean;
}

export function ModernCard({ children, title, icon, onClick, interactive = false }: ModernCardProps): JSX.Element {
  return (
    <div
      onClick={onClick}
      style={{
        background: "white",
        border: "1px solid #e2e8f0",
        borderRadius: "0.875rem",
        padding: "1.5rem",
        transition: "all 0.3s",
        cursor: interactive ? "pointer" : "default",
        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)"
      }}
      onMouseEnter={interactive ? (e) => {
        e.currentTarget.style.boxShadow = "0 8px 24px rgba(0, 0, 0, 0.08)";
        e.currentTarget.style.transform = "translateY(-2px)";
      } : undefined}
      onMouseLeave={interactive ? (e) => {
        e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.05)";
        e.currentTarget.style.transform = "translateY(0)";
      } : undefined}
    >
      {(title || icon) && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
          {icon && <span style={{ fontSize: "1.5rem" }}>{icon}</span>}
          {title && <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: "700", color: "#0f172a" }}>{title}</h3>}
        </div>
      )}
      {children}
    </div>
  );
}

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: string;
  action?: React.ReactNode;
}

export function PageHeader({ title, description, icon, action }: PageHeaderProps): JSX.Element {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: "2rem",
        padding: "1.5rem",
        background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
        borderRadius: "1rem",
        border: "1px solid #e2e8f0"
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.5rem" }}>
          {icon && <span style={{ fontSize: "2rem" }}>{icon}</span>}
          <h1 style={{ margin: 0, fontSize: "1.875rem", fontWeight: "700", color: "#0f172a" }}>{title}</h1>
        </div>
        {description && (
          <p style={{ margin: "0.5rem 0 0 0", color: "#64748b", fontSize: "0.95rem" }}>{description}</p>
        )}
      </div>
      {action && <div style={{ marginLeft: "2rem" }}>{action}</div>}
    </div>
  );
}

interface ModernButtonProps {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger" | "success";
  size?: "sm" | "md" | "lg";
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: React.CSSProperties;
}

export function ModernButton({
  children,
  variant = "primary",
  size = "md",
  onClick,
  disabled = false,
  fullWidth = false,
  style
}: ModernButtonProps): JSX.Element {
  const variants: { [key: string]: { bg: string; text: string; hover: string } } = {
    primary: { bg: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)", text: "white", hover: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)" },
    secondary: { bg: "#f1f5f9", text: "#1e293b", hover: "#e2e8f0" },
    danger: { bg: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)", text: "white", hover: "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)" },
    success: { bg: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)", text: "white", hover: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)" }
  };

  const sizes: { [key: string]: { padding: string; fontSize: string } } = {
    sm: { padding: "0.5rem 1rem", fontSize: "0.875rem" },
    md: { padding: "0.75rem 1.5rem", fontSize: "0.95rem" },
    lg: { padding: "1rem 2rem", fontSize: "1rem" }
  };

  const buttonStyle = (variants[variant] ?? variants.primary)!;
  const sizeStyle = (sizes[size] ?? sizes.md)!;

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: buttonStyle.bg,
        color: buttonStyle.text,
        border: "none",
        borderRadius: "0.625rem",
        padding: sizeStyle.padding,
        fontSize: sizeStyle.fontSize,
        fontWeight: "600",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "all 0.3s",
        width: fullWidth ? "100%" : "auto",
        opacity: disabled ? 0.6 : 1,
        boxShadow: variant === "primary" || variant === "danger" || variant === "success" ? "0 4px 12px rgba(0, 0, 0, 0.15)" : "none",
        ...style
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.currentTarget.style.background = buttonStyle.hover;
          e.currentTarget.style.transform = "translateY(-2px)";
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = buttonStyle.bg;
        e.currentTarget.style.transform = "translateY(0)";
      }}
    >
      {children}
    </button>
  );
}

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps): JSX.Element {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "3rem",
        background: "#f8fafc",
        borderRadius: "1rem",
        border: "2px dashed #e2e8f0"
      }}
    >
      {icon && <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>{icon}</div>}
      <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1.25rem", fontWeight: "700", color: "#0f172a" }}>{title}</h3>
      {description && <p style={{ margin: "0.5rem 0 1.5rem 0", color: "#64748b" }}>{description}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}
