import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { APP_NAME } from "./kit/logo";
import "./globals.css";
import "./workspace/workspace.css";

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Orders, bookings, tables and payments for restaurants, on one screen."
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0e1530" };

export default function RootLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
