"use client";

import { useState } from "react";

type Reservation = {
  id: string;
  guestName: string;
  time: string;
  partySize: number;
  status: "confirmed" | "pending" | "checked-in";
  tableNumber?: string;
};

interface ReservationsPanelProps {
  reservations: Reservation[];
  totalCount: number;
  selectedDate?: string;
  onDateChange?: (date: string) => void;
}

const statusIcons: { [key: string]: string } = {
  confirmed: "✓",
  "pending": "⏱",
  "checked-in": "✓✓"
};

const statusColors: { [key: string]: string } = {
  confirmed: "#22c55e",
  "pending": "#f97316",
  "checked-in": "#3b82f6"
};

export function ReservationsPanel({
  reservations,
  totalCount,
  selectedDate,
  onDateChange
}: ReservationsPanelProps): JSX.Element {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "white",
        borderLeft: "1px solid #e2e8f0"
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "1.5rem",
          borderBottom: "1px solid #e2e8f0",
          background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
          <div>
            <div style={{ fontSize: "0.75rem", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>
              📅 Reservations
            </div>
            <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#0f172a" }}>
              {totalCount} <span style={{ fontSize: "0.875rem", fontWeight: "500", color: "#64748b" }}>bookings</span>
            </div>
            {selectedDate && (
              <div style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.5rem" }}>
                {new Date(selectedDate).toLocaleDateString("en-US", { month: "short", day: "numeric", weekday: "short" })}
              </div>
            )}
          </div>
          <div style={{ fontSize: "2rem" }}>👥</div>
        </div>
      </div>

      {/* Reservations List */}
      <div
        style={{
          flex: 1,
          overflow: "auto",
          padding: "1.25rem"
        }}
      >
        {reservations.length === 0 ? (
          <div style={{ padding: "3rem 1rem", textAlign: "center" }}>
            <div style={{ fontSize: "2rem", marginBottom: "1rem" }}>📭</div>
            <div style={{ color: "#94a3b8", fontSize: "0.875rem", fontWeight: "500" }}>
              No reservations for this time
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {reservations.map((reservation) => (
              <div
                key={reservation.id}
                style={{
                  padding: "1.25rem",
                  background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
                  borderRadius: "0.75rem",
                  border: "1px solid #e2e8f0",
                  cursor: "pointer",
                  transition: "all 0.3s",
                  boxShadow: "0 1px 2px rgba(0, 0, 0, 0.02)"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)";
                  e.currentTarget.style.borderColor = "#cbd5e1";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.08)";
                  e.currentTarget.style.transform = "translateY(-2px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)";
                  e.currentTarget.style.borderColor = "#e2e8f0";
                  e.currentTarget.style.boxShadow = "0 1px 2px rgba(0, 0, 0, 0.02)";
                  e.currentTarget.style.transform = "translateY(0)";
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "0.95rem", fontWeight: "700", color: "#0f172a", marginBottom: "0.25rem" }}>
                      {reservation.guestName}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "500" }}>
                      🕐 {reservation.time}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      fontSize: "0.8rem",
                      fontWeight: "700",
                      color: "white",
                      background: "#3b82f6",
                      padding: "0.375rem 0.875rem",
                      borderRadius: "9999px"
                    }}
                  >
                    👥 {reservation.partySize}
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: "700",
                      color: "white",
                      background: statusColors[reservation.status] || "#94a3b8",
                      padding: "0.375rem 0.875rem",
                      borderRadius: "0.375rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em"
                    }}
                  >
                    {statusIcons[reservation.status]} {reservation.status}
                  </div>
                  {reservation.tableNumber && (
                    <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "700", background: "#f0f4f8", padding: "0.375rem 0.75rem", borderRadius: "0.375rem" }}>
                      🪑 Table {reservation.tableNumber}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reserve Now Button */}
      <div style={{ padding: "1.5rem", borderTop: "1px solid #e2e8f0", background: "#f8fafc" }}>
        <button
          style={{
            width: "100%",
            padding: "1rem",
            background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
            color: "white",
            border: "none",
            borderRadius: "0.75rem",
            fontWeight: "700",
            fontSize: "0.9rem",
            cursor: "pointer",
            transition: "all 0.3s",
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            boxShadow: "0 4px 12px rgba(249, 115, 22, 0.3)"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)";
            e.currentTarget.style.boxShadow = "0 6px 20px rgba(249, 115, 22, 0.4)";
            e.currentTarget.style.transform = "translateY(-2px)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "linear-gradient(135deg, #f97316 0%, #ea580c 100%)";
            e.currentTarget.style.boxShadow = "0 4px 12px rgba(249, 115, 22, 0.3)";
            e.currentTarget.style.transform = "translateY(0)";
          }}
        >
          ➕ RESERVE NOW
        </button>
      </div>
    </div>
  );
}
