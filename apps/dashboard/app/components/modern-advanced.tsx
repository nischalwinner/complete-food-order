"use client";

import React, { useState, useEffect } from "react";

// Toast Notification Component
interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "warning";
  duration?: number;
}

interface ToastContextType {
  toasts: Toast[];
  addToast: (message: string, type: Toast["type"], duration?: number) => void;
  removeToast: (id: string) => void;
}

export const ToastContext = React.createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }): JSX.Element {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (message: string, type: Toast["type"] = "info", duration: number = 3000) => {
    const id = Math.random().toString();
    const toast = { id, message, type, duration };
    setToasts((prev) => [...prev, toast]);

    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

function ToastContainer({
  toasts,
  onRemove
}: {
  toasts: Toast[];
  onRemove: (id: string) => void;
}): JSX.Element {
  return (
    <div
      style={{
        position: "fixed",
        bottom: "2rem",
        right: "2rem",
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        pointerEvents: "none"
      }}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onRemove
}: {
  toast: Toast;
  onRemove: (id: string) => void;
}): JSX.Element {
  const [isExiting, setIsExiting] = useState(false);

  const colors = {
    success: { bg: "#dcfce7", border: "#22c55e", text: "#166534", icon: "✓" },
    error: { bg: "#fee2e2", border: "#ef4444", text: "#991b1b", icon: "✕" },
    info: { bg: "#dbeafe", border: "#3b82f6", text: "#1e40af", icon: "ℹ" },
    warning: { bg: "#fef3c7", border: "#f59e0b", text: "#92400e", icon: "⚠" }
  };

  const color = colors[toast.type];

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => onRemove(toast.id), 200);
  };

  return (
    <div
      style={{
        background: color.bg,
        border: `2px solid ${color.border}`,
        color: color.text,
        borderRadius: "0.75rem",
        padding: "1rem 1.25rem",
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        minWidth: "280px",
        maxWidth: "400px",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
        pointerEvents: "auto",
        animation: isExiting ? "slideOut 0.2s ease forwards" : "slideIn 0.3s ease",
        fontWeight: 500,
        fontSize: "0.9rem"
      }}
    >
      <span style={{ fontSize: "1.1rem", fontWeight: "700" }}>{color.icon}</span>
      <span style={{ flex: 1 }}>{toast.message}</span>
      <button
        onClick={handleClose}
        style={{
          background: "transparent",
          border: "none",
          color: "inherit",
          cursor: "pointer",
          fontSize: "1.2rem",
          padding: "0",
          display: "flex",
          alignItems: "center",
          opacity: 0.7,
          transition: "opacity 0.2s"
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.opacity = "1";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.opacity = "0.7";
        }}
      >
        ✕
      </button>
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(400px);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes slideOut {
          from {
            transform: translateX(0);
            opacity: 1;
          }
          to {
            transform: translateX(400px);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}

export function useToast(): ToastContextType {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}

// Modern Search Component
interface ModernSearchProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (value: string) => void;
}

export function ModernSearch({
  placeholder = "Search...",
  value = "",
  onChange,
  onSearch
}: ModernSearchProps): JSX.Element {
  const [inputValue, setInputValue] = useState(value);

  return (
    <div
      style={{
        position: "relative",
        display: "inline-block",
        width: "100%"
      }}
    >
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          background: "white",
          border: "1px solid #cbd5e1",
          borderRadius: "0.625rem",
          padding: "0 1rem",
          transition: "all 0.2s"
        }}
      >
        <span style={{ color: "#94a3b8", fontSize: "1.1rem", marginRight: "0.5rem" }}>
          🔍
        </span>
        <input
          type="text"
          placeholder={placeholder}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            onChange?.(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              onSearch?.(inputValue);
            }
          }}
          style={{
            flex: 1,
            border: "none",
            outline: "none",
            padding: "0.75rem 0",
            fontSize: "0.9rem",
            background: "transparent"
          }}
        />
        {inputValue && (
          <button
            onClick={() => {
              setInputValue("");
              onChange?.("");
            }}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "#94a3b8",
              fontSize: "1.1rem",
              padding: "0",
              display: "flex",
              alignItems: "center"
            }}
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

// Filter Badge Component
interface FilterBadgeProps {
  label: string;
  value?: string;
  onRemove?: () => void;
  onClick?: () => void;
  active?: boolean;
  variant?: "default" | "primary" | "success" | "danger";
}

export function FilterBadge({
  label,
  value,
  onRemove,
  onClick,
  active = false,
  variant = "default"
}: FilterBadgeProps): JSX.Element {
  const colors = {
    default: { bg: active ? "#f97316" : "#f1f5f9", text: active ? "white" : "#64748b", border: active ? "#f97316" : "#cbd5e1" },
    primary: { bg: "rgba(249, 115, 22, 0.1)", text: "#c2410c", border: "#fed7aa" },
    success: { bg: "rgba(34, 197, 94, 0.1)", text: "#15803d", border: "#bbf7d0" },
    danger: { bg: "rgba(239, 68, 68, 0.1)", text: "#7f1d1d", border: "#fecaca" }
  };

  const color = colors[variant];

  const buttonStyle = {
    background: color.bg,
    color: color.text,
    border: `1px solid ${color.border}`,
    borderRadius: "0.5rem",
    padding: "0.5rem 1rem",
    fontSize: "0.85rem",
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.2s",
    whiteSpace: "nowrap" as const
  };

  if (onClick) {
    return (
      <button
        onClick={onClick}
        style={buttonStyle}
        onMouseEnter={(e) => {
          if (!active) {
            e.currentTarget.style.background = "#e2e8f0";
          }
        }}
        onMouseLeave={(e) => {
          if (!active) {
            e.currentTarget.style.background = color.bg;
          }
        }}
      >
        {label}
      </button>
    );
  }

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.5rem",
        background: color.bg,
        color: color.text,
        border: `1px solid ${color.border}`,
        borderRadius: "0.5rem",
        padding: "0.375rem 0.75rem",
        fontSize: "0.8rem",
        fontWeight: 600,
        whiteSpace: "nowrap"
      }}
    >
      <span>{label}</span>
      {value && <span style={{ opacity: 0.7 }}>: {value}</span>}
      {onRemove && (
        <button
          onClick={onRemove}
          style={{
            background: "transparent",
            border: "none",
            cursor: "pointer",
            color: "inherit",
            fontSize: "0.9rem",
            padding: "0",
            marginLeft: "0.25rem",
            opacity: 0.7,
            transition: "opacity 0.2s"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.opacity = "1";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.opacity = "0.7";
          }}
        >
          ✕
        </button>
      )}
    </div>
  );
}

// Status Badge Component
interface StatusBadgeProps {
  status: string;
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps): JSX.Element {
  const statuses = {
    active: { bg: "rgba(34, 197, 94, 0.1)", text: "#15803d", dot: "#22c55e" },
    inactive: { bg: "rgba(107, 114, 128, 0.1)", text: "#4b5563", dot: "#6b7280" },
    pending: { bg: "rgba(249, 115, 22, 0.1)", text: "#c2410c", dot: "#f97316" },
    completed: { bg: "rgba(34, 197, 94, 0.1)", text: "#15803d", dot: "#22c55e" },
    cancelled: { bg: "rgba(239, 68, 68, 0.1)", text: "#7f1d1d", dot: "#ef4444" },
    warning: { bg: "rgba(245, 158, 11, 0.1)", text: "#92400e", dot: "#f59e0b" },
    confirmed: { bg: "rgba(34, 197, 94, 0.1)", text: "#15803d", dot: "#22c55e" },
    checked_in: { bg: "rgba(59, 130, 246, 0.1)", text: "#1d4ed8", dot: "#3b82f6" }
  };

  const colors = statuses[status as keyof typeof statuses] ?? statuses.warning;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.5rem",
        background: colors.bg,
        color: colors.text,
        borderRadius: "0.375rem",
        padding: "0.375rem 0.75rem",
        fontSize: "0.8rem",
        fontWeight: 600
      }}
    >
      <span
        style={{
          width: "6px",
          height: "6px",
          borderRadius: "999px",
          background: colors.dot
        }}
      />
      {label || status.charAt(0).toUpperCase() + status.slice(1)}
    </div>
  );
}

// Modal Component
interface ModalProps {
  isOpen: boolean;
  title?: string;
  children: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
}

export function Modal({ isOpen, title, children, onClose, footer, size = "md" }: ModalProps): JSX.Element {
  if (!isOpen) return <></>;

  const sizes = {
    sm: "400px",
    md: "600px",
    lg: "800px"
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        animation: "fadeIn 0.2s ease"
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "white",
          borderRadius: "0.875rem",
          maxWidth: sizes[size],
          width: "90%",
          maxHeight: "90vh",
          overflow: "auto",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.15)",
          animation: "slideUp 0.3s ease"
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div
            style={{
              padding: "1.5rem",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}
          >
            <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 700, color: "#0f172a" }}>
              {title}
            </h2>
            <button
              onClick={onClose}
              style={{
                background: "transparent",
                border: "none",
                fontSize: "1.5rem",
                cursor: "pointer",
                color: "#94a3b8",
                padding: "0"
              }}
            >
              ✕
            </button>
          </div>
        )}

        <div style={{ padding: "1.5rem" }}>{children}</div>

        {footer && (
          <div
            style={{
              padding: "1.5rem",
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              gap: "1rem",
              justifyContent: "flex-end"
            }}
          >
            {footer}
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from {
            transform: translateY(20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}

// Tabs Component
interface TabItem {
  id: string;
  label: string;
  icon?: string;
  badge?: number;
}

interface TabsProps {
  tabs: TabItem[];
  activeTabId: string;
  onTabChange: (id: string) => void;
  children?: React.ReactNode;
}

export function Tabs({ tabs, activeTabId, onTabChange, children }: TabsProps): JSX.Element {
  return (
    <div>
      <div
        style={{
          display: "flex",
          gap: "0.25rem",
          borderBottom: "1px solid #e2e8f0",
          background: "#f8fafc"
        }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            style={{
              flex: 1,
              padding: "1rem 1.25rem",
              background: activeTabId === tab.id ? "white" : "transparent",
              border: activeTabId === tab.id ? "2px solid #f97316" : "none",
              borderBottom: activeTabId === tab.id ? "none" : "1px solid transparent",
              color: activeTabId === tab.id ? "#f97316" : "#64748b",
              fontWeight: activeTabId === tab.id ? 700 : 600,
              cursor: "pointer",
              transition: "all 0.2s",
              fontSize: "0.9rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem"
            }}
            onMouseEnter={(e) => {
              if (activeTabId !== tab.id) {
                e.currentTarget.style.background = "#f1f5f9";
              }
            }}
            onMouseLeave={(e) => {
              if (activeTabId !== tab.id) {
                e.currentTarget.style.background = "transparent";
              }
            }}
          >
            {tab.icon && <span>{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge ? (
              <span
                style={{
                  background: "#f97316",
                  color: "white",
                  borderRadius: "999px",
                  padding: "0.125rem 0.5rem",
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  marginLeft: "0.25rem"
                }}
              >
                {tab.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}
