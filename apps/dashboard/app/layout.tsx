import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./workspace/workspace.css";

export const metadata: Metadata = {
  title: "RestaurantOS",
  description: "Orders, bookings, tables and payments for restaurants, on one screen."
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#14261e" };

export default function RootLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
