"use client";

import React from "react";

interface TableProps {
  columns: Array<{
    key: string;
    label: string;
    render?: (value: any, row: any) => React.ReactNode;
    width?: string;
  }>;
  data: any[];
  loading?: boolean;
  onRowClick?: (row: any) => void;
  actions?: Array<{
    label: string;
    icon?: string;
    onClick: (row: any) => void;
    variant?: "primary" | "danger" | "secondary";
  }>;
}

export function ModernTable({ columns, data, loading = false, onRowClick, actions }: TableProps): JSX.Element {
  if (loading) {
    return (
      <div style={{ padding: "2rem", textAlign: "center", color: "#94a3b8" }}>
        Loading...
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div style={{ padding: "2rem", textAlign: "center", color: "#94a3b8" }}>
        No data available
      </div>
    );
  }

  return (
    <div style={{ overflowX: "auto" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          background: "white",
          borderRadius: "0.875rem",
          overflow: "hidden",
          border: "1px solid #e2e8f0"
        }}
      >
        <thead>
          <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{
                  padding: "1rem 1.5rem",
                  textAlign: "left",
                  fontSize: "0.875rem",
                  fontWeight: "700",
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  width: col.width
                }}
              >
                {col.label}
              </th>
            ))}
            {actions && actions.length > 0 && (
              <th
                style={{
                  padding: "1rem 1.5rem",
                  textAlign: "center",
                  fontSize: "0.875rem",
                  fontWeight: "700",
                  color: "#64748b"
                }}
              >
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr
              key={row.id || idx}
              onClick={() => onRowClick?.(row)}
              style={{
                borderBottom: "1px solid #e2e8f0",
                cursor: onRowClick ? "pointer" : "default",
                transition: "background 0.2s",
                background: idx % 2 === 0 ? "white" : "#f8fafc"
              }}
              onMouseEnter={(e) => {
                if (onRowClick) {
                  e.currentTarget.style.background = "#f1f5f9";
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = idx % 2 === 0 ? "white" : "#f8fafc";
              }}
            >
              {columns.map((col) => (
                <td
                  key={`${row.id || idx}-${col.key}`}
                  style={{
                    padding: "1rem 1.5rem",
                    fontSize: "0.9rem",
                    color: "#1e293b"
                  }}
                >
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
              {actions && actions.length > 0 && (
                <td style={{ padding: "1rem 1.5rem", textAlign: "center" }}>
                  <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center" }}>
                    {actions.map((action) => (
                      <button
                        key={action.label}
                        onClick={(e) => {
                          e.stopPropagation();
                          action.onClick(row);
                        }}
                        style={{
                          background: action.variant === "danger" ? "#ef4444" : action.variant === "primary" ? "#f97316" : "#f1f5f9",
                          color: action.variant === "secondary" ? "#1e293b" : "white",
                          border: "none",
                          borderRadius: "0.5rem",
                          padding: "0.5rem 0.75rem",
                          fontSize: "0.875rem",
                          cursor: "pointer",
                          transition: "all 0.2s",
                          fontWeight: "600"
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = "scale(1.05)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "scale(1)";
                        }}
                      >
                        {action.icon && <span>{action.icon} </span>}
                        {action.label}
                      </button>
                    ))}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface FormProps {
  title?: string;
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
  submitLabel?: string;
  loading?: boolean;
  error?: string;
}

export function ModernForm({ title, onSubmit, children, submitLabel = "Submit", loading = false, error }: FormProps): JSX.Element {
  return (
    <form
      onSubmit={onSubmit}
      style={{
        background: "white",
        border: "1px solid #e2e8f0",
        borderRadius: "0.875rem",
        padding: "2rem",
        maxWidth: "600px"
      }}
    >
      {title && (
        <h2 style={{ margin: "0 0 1.5rem 0", fontSize: "1.5rem", fontWeight: "700", color: "#0f172a" }}>
          {title}
        </h2>
      )}
      {error && (
        <div
          style={{
            marginBottom: "1.5rem",
            padding: "1rem",
            background: "#fee2e2",
            color: "#991b1b",
            borderRadius: "0.5rem",
            border: "1px solid #fecaca",
            fontSize: "0.9rem"
          }}
        >
          ⚠️ {error}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginBottom: "1.5rem" }}>
        {children}
      </div>
      <button
        type="submit"
        disabled={loading}
        style={{
          width: "100%",
          padding: "0.875rem",
          background: loading ? "#cbd5e1" : "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
          color: "white",
          border: "none",
          borderRadius: "0.625rem",
          fontWeight: "700",
          fontSize: "0.95rem",
          cursor: loading ? "not-allowed" : "pointer",
          transition: "all 0.3s",
          boxShadow: loading ? "none" : "0 4px 12px rgba(249, 115, 22, 0.3)"
        }}
        onMouseEnter={(e) => {
          if (!loading) {
            e.currentTarget.style.background = "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)";
            e.currentTarget.style.transform = "translateY(-2px)";
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "linear-gradient(135deg, #f97316 0%, #ea580c 100%)";
          e.currentTarget.style.transform = "translateY(0)";
        }}
      >
        {loading ? "Submitting..." : submitLabel}
      </button>
    </form>
  );
}

interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}

export function FormField({ label, required = false, error, children }: FormFieldProps): JSX.Element {
  return (
    <div>
      <label
        style={{
          display: "block",
          marginBottom: "0.5rem",
          fontSize: "0.9rem",
          fontWeight: "600",
          color: "#0f172a"
        }}
      >
        {label}
        {required && <span style={{ color: "#ef4444", marginLeft: "0.25rem" }}>*</span>}
      </label>
      {children}
      {error && (
        <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.8rem", color: "#ef4444" }}>
          {error}
        </p>
      )}
    </div>
  );
}

interface FormInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  multiline?: boolean;
}

export function FormInput({ error, multiline = false, onChange, ...props }: FormInputProps): JSX.Element {
  if (multiline) {
    return (
      <textarea
        id={props.id}
        name={props.name}
        className={props.className}
        placeholder={props.placeholder}
        value={props.value}
        defaultValue={props.defaultValue}
        disabled={props.disabled}
        required={props.required}
        onChange={onChange as unknown as React.ChangeEventHandler<HTMLTextAreaElement>}
        style={{
          width: "100%",
          minHeight: "90px",
          padding: "0.75rem 1rem",
          border: error ? "2px solid #ef4444" : "1px solid #cbd5e1",
          borderRadius: "0.5rem",
          fontSize: "0.9rem",
          transition: "all 0.2s",
          boxSizing: "border-box",
          fontFamily: "inherit",
          resize: "vertical"
        }}
      />
    );
  }

  return (
    <input
      {...props}
      style={{
        width: "100%",
        padding: "0.75rem 1rem",
        border: error ? "2px solid #ef4444" : "1px solid #cbd5e1",
        borderRadius: "0.5rem",
        fontSize: "0.9rem",
        transition: "all 0.2s",
        boxSizing: "border-box"
      }}
      onFocus={(e) => {
        if (!error) {
          e.currentTarget.style.borderColor = "#f97316";
          e.currentTarget.style.boxShadow = "0 0 0 3px rgba(249, 115, 22, 0.1)";
        }
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = error ? "#ef4444" : "#cbd5e1";
        e.currentTarget.style.boxShadow = "none";
      }}
    />
  );
}
