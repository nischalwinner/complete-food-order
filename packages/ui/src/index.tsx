import * as React from "react";

export const designTokens = {
  colors: {
    brand: "#0F172A",
    slate: "#334155",
    accent: "#F97316",
    success: "#10B981",
    warning: "#F59E0B",
    danger: "#EF4444",
    info: "#3B82F6",
    purple: "#8B5CF6",
    background: "#F8FAFC",
    surface: "#FFFFFF",
    border: "#E2E8F0",
    text: "#1E293B",
    muted: "#64748B",
    disabled: "#94A3B8"
  },
  radius: {
    sm: 8,
    md: 10,
    lg: 12
  },
  spacing: {
    xxs: 4,
    xs: 8,
    sm: 12,
    md: 16,
    lg: 24,
    xl: 32
  }
};

export type ButtonVariant = "primary" | "secondary" | "success" | "danger" | "ghost";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

export function Button({ variant = "primary", fullWidth = false, className = "", children, ...props }: ButtonProps): JSX.Element {
  return (
    <button
      className={[
        "ui-button",
        `ui-button-${variant}`,
        fullWidth ? "ui-button-full" : "",
        className
      ].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: "default" | "panel" | "primary";
}

export function Card({ tone = "default", className = "", children, ...props }: CardProps): JSX.Element {
  return (
    <div className={["ui-card", `ui-card-${tone}`, className].filter(Boolean).join(" ")} {...props}>
      {children}
    </div>
  );
}

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: "success" | "warning" | "danger" | "info" | "neutral" | "purple" | "slate";
}

export function StatusBadge({ tone = "neutral", className = "", children, ...props }: StatusBadgeProps): JSX.Element {
  return (
    <span className={["status-badge", `status-${tone}`, className].filter(Boolean).join(" ")} {...props}>
      {children}
    </span>
  );
}

export interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function PageHeader({ title, description, action }: PageHeaderProps): JSX.Element {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {description ? <p className="page-subtitle">{description}</p> : null}
      </div>
      {action ? <div className="page-header-action">{action}</div> : null}
    </div>
  );
}

export interface AppShellProps {
  title: string;
  children: React.ReactNode;
}

export function AppShell({ title, children }: AppShellProps): JSX.Element {
  return (
    <div className="theme-shell">
      <div className="app-shell">
        <header className="page-header-band">
          <h1>{title}</h1>
        </header>
        <div className="page-body">{children}</div>
      </div>
    </div>
  );
}
