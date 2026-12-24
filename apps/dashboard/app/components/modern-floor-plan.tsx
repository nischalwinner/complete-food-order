"use client";

import { useState } from "react";

type Table = {
  id: string;
  name: string;
  tableNumber?: string;
  capacity: number;
  status: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

type FloorPlan = {
  id: string;
  name: string;
  width: number;
  height: number;
};

type Reservation = {
  id: string;
  guestName: string;
  time: string;
  partySize: number;
  status: "confirmed" | "pending" | "checked-in";
  tableNumber?: string;
};

interface ModernFloorPlanProps {
  floorPlan: FloorPlan | null;
  tables: Table[];
  reservations: Reservation[];
  onTableSelect?: (tableId: string) => void;
  loading?: boolean;
}

const statusColors: { [key: string]: { bg: string; dot: string; label: string; icon: string } } = {
  AVAILABLE: { bg: "#dcfce7", dot: "#22c55e", label: "Available", icon: "✓" },
  OCCUPIED: { bg: "#fef3c7", dot: "#f97316", label: "Occupied", icon: "👥" },
  RESERVED: { bg: "#dbeafe", dot: "#3b82f6", label: "Reserved", icon: "📅" },
  CLEANING: { bg: "#f3e8ff", dot: "#a78bfa", label: "Cleaning", icon: "🧹" }
};

export function ModernFloorPlan({
  floorPlan,
  tables,
  reservations,
  onTableSelect,
  loading = false
}: ModernFloorPlanProps): JSX.Element {
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [hoveredTableId, setHoveredTableId] = useState<string | null>(null);
  const [tooltipData, setTooltipData] = useState<{ x: number; y: number; table: Table } | null>(null);

  if (loading || !floorPlan) {
    return (
      <div style={{ padding: "2rem", textAlign: "center", color: "#94a3b8" }}>
        Loading floor plan...
      </div>
    );
  }

  const scale = Math.min(800 / (floorPlan.width || 800), 500 / (floorPlan.height || 600));

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "1.5rem",
        padding: "2rem",
        background: "white",
        borderRadius: "1rem",
        border: "1px solid #e2e8f0",
        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)"
      }}
    >
      {/* Floor Plan Canvas */}
      <div
        style={{
          background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
          borderRadius: "0.75rem",
          border: "1px solid #e2e8f0",
          padding: "1.5rem",
          overflow: "auto",
          minHeight: "500px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <svg
          width={Math.min(800, (floorPlan.width || 800) * scale)}
          height={Math.min(500, (floorPlan.height || 600) * scale)}
          viewBox={`0 0 ${floorPlan.width || 800} ${floorPlan.height || 600}`}
          style={{ background: "white", borderRadius: "0.5rem", border: "2px solid #cbd5e1", filter: "drop-shadow(0 4px 6px rgba(0, 0, 0, 0.07))" }}
        >
          {/* Grid background */}
          <defs>
            <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width={floorPlan.width || 800} height={floorPlan.height || 600} fill="url(#grid)" />

          {/* Tables */}
          {tables.map((table) => {
            const isSelected = selectedTableId === table.id;
            const isHovered = hoveredTableId === table.id;
            const colors = statusColors[table.status] ?? statusColors.AVAILABLE!;
            const radius = Math.min(table.width, table.height) / 2;

            return (
              <g
                key={table.id}
                onClick={() => {
                  setSelectedTableId(table.id);
                  onTableSelect?.(table.id);
                }}
                onMouseEnter={() => {
                  setHoveredTableId(table.id);
                  setTooltipData({ x: table.x, y: table.y, table });
                }}
                onMouseLeave={() => {
                  setHoveredTableId(null);
                  setTooltipData(null);
                }}
                style={{ cursor: "pointer" }}
              >
                {/* Table circle - enhanced with animation */}
                <circle
                  cx={table.x + table.width / 2}
                  cy={table.y + table.height / 2}
                  r={radius}
                  fill={colors.bg}
                  stroke={isSelected ? "#f97316" : isHovered ? "#ea580c" : colors.dot}
                  strokeWidth={isSelected ? 5 : isHovered ? 3 : 2.5}
                  opacity={1}
                  style={{
                    transition: "all 0.3s ease",
                    filter: isHovered || isSelected ? "drop-shadow(0 4px 8px rgba(0, 0, 0, 0.15))" : "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.08))"
                  }}
                />

                {/* Highlight ring on hover */}
                {isHovered && (
                  <circle
                    cx={table.x + table.width / 2}
                    cy={table.y + table.height / 2}
                    r={radius + 8}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth={1.5}
                    opacity={0.3}
                    style={{ animation: "pulse 2s infinite" }}
                  />
                )}

                {/* Status dot - enhanced */}
                <circle
                  cx={table.x + table.width / 2}
                  cy={table.y + table.height / 2 - radius + 10}
                  r={isHovered || isSelected ? 7 : 5}
                  fill={colors.dot}
                  style={{
                    transition: "all 0.2s",
                    filter: "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.25))"
                  }}
                />

                {/* Table label */}
                <text
                  x={table.x + table.width / 2}
                  y={table.y + table.height / 2 + 2}
                  textAnchor="middle"
                  fontSize={isHovered || isSelected ? "16" : "14"}
                  fontWeight="700"
                  fill="#1e293b"
                  style={{
                    pointerEvents: "none",
                    transition: "font-size 0.2s",
                    textShadow: isHovered || isSelected ? "0 1px 2px rgba(0,0,0,0.1)" : "none"
                  }}
                >
                  {table.tableNumber || table.name.replace("Table ", "")}
                </text>

                {/* Capacity */}
                <text
                  x={table.x + table.width / 2}
                  y={table.y + table.height / 2 + 18}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#64748b"
                  style={{ pointerEvents: "none" }}
                >
                  {table.capacity} seats
                </text>

                {/* Status badge on hover */}
                {(isHovered || isSelected) && (
                  <text
                    x={table.x + table.width / 2}
                    y={table.y + table.height / 2 + 35}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill={colors.dot}
                    style={{ pointerEvents: "none" }}
                  >
                    {colors.icon} {colors.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div style={{ display: "flex", gap: "1.5rem", justifyContent: "center", padding: "1.25rem", background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)", borderRadius: "0.75rem", border: "1px solid #e2e8f0", flexWrap: "wrap" }}>
        {Object.entries(statusColors).map(([status, statusEntry]) => {
          const colors = statusEntry ?? statusColors.AVAILABLE!;
          return (
            <div
              key={status}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.5rem 1rem",
                background: "white",
                borderRadius: "0.5rem",
                border: "1px solid " + colors.dot,
                transition: "all 0.2s"
              }}
            >
              <div
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  background: colors.dot,
                  boxShadow: `0 2px 4px ${colors.dot}40`
                }}
              />
              <span style={{ fontSize: "0.875rem", fontWeight: "600", color: "#1e293b" }}>
                {colors.icon} {colors.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Selected Table Info Card */}
      {selectedTableId && (
        <div
          style={{
            padding: "1.5rem",
            background: "linear-gradient(135deg, #f0f9ff 0%, #ecfdf5 100%)",
            borderRadius: "0.75rem",
            border: "2px solid #0ea5e9",
            borderLeft: "5px solid #0ea5e9",
            boxShadow: "0 4px 12px rgba(6, 182, 212, 0.15)"
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "1rem"
            }}
          >
            <div style={{ fontSize: "0.75rem", fontWeight: "700", color: "#0369a1", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              ✓ Table Selected
            </div>
            <button
              onClick={() => setSelectedTableId(null)}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                fontSize: "1.2rem",
                color: "#0369a1",
                padding: "0"
              }}
            >
              ✕
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div
              style={{
                width: "50px",
                height: "50px",
                borderRadius: "0.5rem",
                background: "#f0f4f8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.5rem"
              }}
            >
              🪑
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "1.25rem", fontWeight: "700", color: "#0f172a", marginBottom: "0.25rem" }}>
                {tables.find((t) => t.id === selectedTableId)?.name}
              </div>
              <div style={{ fontSize: "0.9rem", color: "#64748b" }}>
                Capacity: <span style={{ fontWeight: "700", color: "#0f172a" }}>{tables.find((t) => t.id === selectedTableId)?.capacity} guests</span>
                <span style={{ margin: "0 0.5rem", color: "#cbd5e1" }}>•</span>
                Status: <span style={{ fontWeight: "700", color: statusColors[tables.find((t) => t.id === selectedTableId)?.status || ""]?.dot || "#1e293b" }}>
                  {statusColors[tables.find((t) => t.id === selectedTableId)?.status || ""]?.label || "Unknown"}
                </span>
              </div>
            </div>
            <button
              style={{
                background: "#0ea5e9",
                color: "white",
                border: "none",
                borderRadius: "0.5rem",
                padding: "0.75rem 1.25rem",
                fontWeight: "700",
                cursor: "pointer",
                transition: "all 0.2s"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#0284c7";
                e.currentTarget.style.transform = "scale(1.05)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "#0ea5e9";
                e.currentTarget.style.transform = "scale(1)";
              }}
            >
              🪑 Reserve
            </button>
          </div>
        </div>
      )}

      {/* CSS Animations */}
      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 0.3;
            r: auto;
          }
          50% {
            opacity: 0.6;
          }
        }
      `}</style>
    </div>
  );
}
