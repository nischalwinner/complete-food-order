"use client";

import React, { ReactNode } from "react";
import { ModernHeader } from "./modern-header";

interface ModernAppShellProps {
  children: ReactNode;
  title: string;
  description?: string;
  showBackButton?: boolean;
}

export function ModernAppShell({
  children,
  title,
  description,
  showBackButton = true
}: ModernAppShellProps): JSX.Element {
  return (
    <>
      <ModernHeader title={title} showBackButton={showBackButton} />
      <div style={{ marginTop: "64px", padding: "2rem", background: "#f0f4f8", minHeight: "100vh" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          {description && (
            <p
              style={{
                margin: "0 0 2rem 0",
                fontSize: "1rem",
                color: "#64748b",
                maxWidth: "700px"
              }}
            >
              {description}
            </p>
          )}
          {children}
        </div>
      </div>
    </>
  );
}
