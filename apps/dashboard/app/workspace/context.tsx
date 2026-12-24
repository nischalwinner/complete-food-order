"use client";

import { createContext, useContext } from "react";
import type { Restaurant, Summary } from "../lib/types";

export const VIEWS = [
  "home", "sell", "orders", "bookings", "tables", "kitchen", "menu", "customers", "emails", "reports", "staff", "settings", "clients"
] as const;
export type View = (typeof VIEWS)[number];

export type Me = { sub: string; email: string; name: string; globalRole: string };

/** What the Sell screen should start with. */
export type SellTarget = { orderId?: string; tableId?: string };

export type Workspace = {
  me: Me;
  restaurant: Restaurant;
  restaurants: Restaurant[];
  summary: Summary | null;
  isManager: boolean;
  isOwner: boolean;
  canSell: boolean;
  reloadSummary: () => Promise<void>;
  reloadRestaurants: () => Promise<void>;
  selectRestaurant: (id: string) => void;
  go: (view: View) => void;
  openOrder: (id: string) => void;
  sell: (target: SellTarget) => void;
  /** Opens the Emails screen with a message already addressed. */
  emailTo: (addresses: string[]) => void;
};

export const WorkspaceContext = createContext<Workspace | null>(null);

export function useWorkspace(): Workspace {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace needs a WorkspaceContext");
  return value;
}
