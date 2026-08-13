"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { clearAuthTokens, getAccessToken, apiFetch, getRoleFromToken } from "../lib/api";

type AppShellProps = {
  children: ReactNode;
  title: string;
  description?: string;
};

const navItems = [
  { href: "/", label: "Dashboard" },
  { href: "/restaurants", label: "Restaurants" },
  { href: "/branches", label: "Branches" },
  { href: "/staff", label: "Staff" },
  { href: "/pos", label: "POS" },
  { href: "/orders", label: "Orders" },
  { href: "/tables", label: "Floor Plan" },
  { href: "/reservations", label: "Reservations" },
  { href: "/menu", label: "Menu" },
  { href: "/customers", label: "Customers" },
  { href: "/kitchen", label: "Kitchen" },
  { href: "/analytics", label: "Analytics" },
  { href: "/reports", label: "Reports" },
  { href: "/marketing", label: "Marketing" },
  { href: "/settings", label: "Settings" }
];

export function AppShell({ children, title, description }: AppShellProps): JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    setIsLoggedIn(Boolean(token));
    const storedId = typeof window !== "undefined" ? window.localStorage.getItem("selectedRestaurantId") : null;
    setSelectedRestaurantId(storedId);

    async function loadMe() {
      if (!token) {
        setMounted(true);
        return;
      }
      try {
        const me = await apiFetch<{ sub: string; email: string; globalRole: string; }>("/auth/me");
        setUserName(me.email ?? "");
        setUserRole(me.globalRole ?? null);
      } catch {
        // ignore - user will be treated as logged out if fetch fails
        setIsLoggedIn(false);
      } finally {
        setMounted(true);
      }
    }

    void loadMe();
  }, []);

  function handleLogout(): void {
    clearAuthTokens();
    setIsLoggedIn(false);
    router.push("/login");
  }

  if (!mounted) {
    return (
      <div className="app-shell">
        <aside className="sidebar" aria-hidden="true">
          <div className="sidebar-header" />
        </aside>
        <main className="main-panel">
          <header className="topbar" aria-hidden="true" />
          <div className="content-wrap">
            <div className="page-header">
              <div>
                <h1 className="page-title">{title}</h1>
              </div>
            </div>
            {children}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="brand-mark">R</div>
          <div>
            <div className="brand-name">RestaurantOS</div>
            <small style={{ color: "rgba(255,255,255,0.72)", display: "block" }}>Operations Suite</small>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Sidebar navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "sidebar-link",
                pathname === item.href ? "active" : ""
              ].filter(Boolean).join(" ")}
            >
              <span className="nav-dot" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-group">
            <div className="select-shell">
              <span style={{ fontWeight: 700 }}>Restaurant</span>
              <span style={{ color: "var(--text-500)" }}>{selectedRestaurantId ? ` — ${selectedRestaurantId}` : " — Demo tenant"}</span>
            </div>
            <div className="search-box">
              <span aria-hidden="true">⌕</span>
              <input aria-label="Quick search" placeholder="Search menu, orders, guests..." />
            </div>
          </div>

          <div className="topbar-actions">
            <button type="button" className="ui-button ui-button-primary">New Order</button>
            <button type="button" className="icon-button" aria-label="Notifications">🔔</button>
            <div className="user-pill">
              <div className="user-avatar">{userName ? userName.charAt(0).toUpperCase() : "U"}</div>
              <div>
                <div style={{ fontWeight: 700 }}>{userName ?? "Guest"}</div>
                <small style={{ color: "var(--text-500)" }}>{userRole ?? "—"}</small>
              </div>
            </div>
            {isLoggedIn ? (
              <button type="button" className="ui-button ui-button-secondary" onClick={handleLogout}>Logout</button>
            ) : (
              <Link href="/login" className="ui-button ui-button-secondary">Login</Link>
            )}
          </div>
        </header>

        <div className="content-wrap">
          <div className="page-header">
            <div>
              <h1 className="page-title">{title}</h1>
              {description ? <p className="page-subtitle">{description}</p> : null}
            </div>
            <div className="page-header-action">
              <button type="button" className="ui-button ui-button-primary">Create</button>
            </div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
