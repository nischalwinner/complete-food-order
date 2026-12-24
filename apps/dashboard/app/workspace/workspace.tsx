"use client";

import {
  BarChart3, Building2, CalendarDays, ChefHat, ClipboardList, Grid3X3, House, LogOut, Mail, Maximize, MoreHorizontal, Settings, ShoppingBag, UserCog, Users, UtensilsCrossed, WifiOff,
  type LucideIcon
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "../kit/logo";
import { Btn, Empty, LoadState, NoticeProvider, Sheet } from "../kit/kit";
import { clearAuthTokens, getAccessToken, SIGNED_OUT_EVENT } from "../lib/api";
import type { Restaurant, Summary } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { BookingsView } from "./bookings";
import { type Me, type SellTarget, type View, VIEWS, type Workspace as WorkspaceValue, WorkspaceContext } from "./context";
import { ClientsView } from "./clients";
import { CustomersView } from "./customers";
import { EmailsView } from "./emails";
import { HomeView } from "./home";
import { KitchenView } from "./kitchen";
import { MenuView } from "./menu";
import { OrderSheet } from "./order-sheet";
import { OrdersView } from "./orders";
import { ReportsView } from "./reports";
import { SellView } from "./sell";
import { AddRestaurant, SettingsView } from "./settings";
import { StaffView } from "./staff";
import { TablesView } from "./tables";

type NavItem = { view: View; label: string; icon: LucideIcon };

const MAIN: NavItem[] = [
  { view: "home", label: "Home", icon: House },
  { view: "sell", label: "Sell", icon: ShoppingBag },
  { view: "orders", label: "Orders", icon: ClipboardList },
  { view: "bookings", label: "Bookings", icon: CalendarDays },
  { view: "tables", label: "Tables", icon: Grid3X3 }
];

const MORE: Array<NavItem & { hint: string }> = [
  { view: "kitchen", label: "Kitchen", icon: ChefHat, hint: "Dishes to make" },
  { view: "menu", label: "Menu", icon: UtensilsCrossed, hint: "Dishes, prices, extras" },
  { view: "customers", label: "Customers", icon: Users, hint: "Who orders and books" },
  { view: "emails", label: "Emails", icon: Mail, hint: "Write to guests" },
  { view: "reports", label: "Reports", icon: BarChart3, hint: "Sales and best sellers" },
  { view: "staff", label: "Staff", icon: UserCog, hint: "Your team and access" },
  { view: "settings", label: "Settings", icon: Settings, hint: "Hours, online, branches" },
  { view: "clients", label: "Clients", icon: Building2, hint: "Restaurants you sell to" }
];

const RESTAURANT_KEY = "selectedRestaurantId";

function allowedViews(role: string): View[] {
  if (role === "KITCHEN") return ["kitchen", "orders"];
  if (role === "FOH") return ["home", "sell", "orders", "bookings", "tables", "kitchen"];
  if (role === "SUPER_ADMIN") return [...VIEWS];
  return VIEWS.filter((view) => view !== "clients" && (role !== "MANAGER" || view !== "settings"));
}

function viewFromUrl(): View | null {
  const wanted = new URLSearchParams(window.location.search).get("view");
  return VIEWS.find((view) => view === wanted) ?? null;
}

function chime(context: AudioContext): void {
  [660, 880].forEach((frequency, index) => {
    const start = context.currentTime + index * 0.18;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0.25, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
    tone.connect(volume).connect(context.destination);
    tone.start(start);
    tone.stop(start + 0.4);
  });
}

export function Workspace(): JSX.Element {
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const leave = (): void => router.replace("/login");
    if (!getAccessToken()) {
      leave();
      return undefined;
    }
    setSignedIn(true);
    window.addEventListener(SIGNED_OUT_EVENT, leave);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, leave);
  }, [router]);
  return <NoticeProvider>{signedIn ? <SignedIn /> : <LoadState error={null} retry={() => undefined} what="your restaurant" />}</NoticeProvider>;
}

function SignedIn(): JSX.Element {
  const router = useRouter();
  const me = useLoad<Me>("/auth/me");
  const restaurants = useLoad<Restaurant[]>("/restaurants");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => setSelectedId(window.localStorage.getItem(RESTAURANT_KEY)), []);

  const signOut = (): void => {
    clearAuthTokens();
    router.replace("/login");
  };
  const retry = (): void => {
    void me.reload();
    void restaurants.reload();
  };

  if (!me.data || !restaurants.data) return <LoadState error={me.error ?? restaurants.error} retry={retry} what="your restaurant" />;
  const restaurant = restaurants.data.find((item) => item.id === selectedId) ?? restaurants.data[0];
  if (!restaurant) {
    const owner = ["SUPER_ADMIN", "RESTAURANT_OWNER"].includes(me.data.globalRole);
    return (
      <main className="w-start">
        {owner ? (
          <>
            <h1>Add your restaurant</h1>
            <AddRestaurant onAdded={() => void restaurants.reload()} />
          </>
        ) : (
          <Empty title="You're not on a restaurant's team yet">Ask the owner to add you, then sign in again.</Empty>
        )}
        <Btn onClick={signOut}>Sign out</Btn>
      </main>
    );
  }
  return (
    <Shell
      key={restaurant.id}
      me={me.data}
      restaurant={restaurant}
      restaurants={restaurants.data}
      reloadRestaurants={restaurants.reload}
      selectRestaurant={(id) => {
        window.localStorage.setItem(RESTAURANT_KEY, id);
        setSelectedId(id);
      }}
      signOut={signOut}
    />
  );
}

type ShellProps = Pick<WorkspaceValue, "me" | "restaurant" | "restaurants" | "reloadRestaurants" | "selectRestaurant"> & { signOut: () => void };

function Shell({ me, restaurant, restaurants, reloadRestaurants, selectRestaurant, signOut }: ShellProps): JSX.Element {
  const allowed = useMemo(() => allowedViews(me.globalRole), [me.globalRole]);
  const [view, setView] = useState<View>(allowed[0] ?? "home");
  const [moreOpen, setMoreOpen] = useState(false);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const [sellTarget, setSellTarget] = useState<SellTarget | null>(null);
  const [recipients, setRecipients] = useState<string[]>([]);
  const summary = useLoad<Summary>(`/orders/summary?restaurantId=${restaurant.id}`, 12_000);
  const { reload: reloadSummary } = summary;

  useEffect(() => {
    const follow = (): void => {
      const wanted = viewFromUrl();
      setView(wanted && allowed.includes(wanted) ? wanted : allowed[0] ?? "home");
    };
    follow();
    window.addEventListener("popstate", follow);
    return () => window.removeEventListener("popstate", follow);
  }, [allowed]);

  const go = useCallback((next: View): void => {
    setMoreOpen(false);
    setView(next);
    window.history.pushState(null, "", `/dashboard?view=${next}`);
    window.scrollTo(0, 0);
  }, []);

  // Browsers only allow sound after the first touch, so the audio context is made then.
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    const unlock = (): void => {
      audio.current ??= new AudioContext();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);
  const waiting = summary.data?.newOnline ?? 0;
  const previous = useRef<number | null>(null);
  const loaded = summary.data !== null;
  useEffect(() => {
    if (!loaded) return;
    if (previous.current !== null && waiting > previous.current && audio.current) chime(audio.current);
    previous.current = waiting;
    document.title = waiting ? `(${waiting}) New orders · ${restaurant.name}` : restaurant.name;
  }, [loaded, waiting, restaurant.name]);

  const role = me.globalRole;
  const value = useMemo<WorkspaceValue>(() => ({
    me,
    restaurant,
    restaurants,
    summary: summary.data,
    isManager: ["SUPER_ADMIN", "RESTAURANT_OWNER", "MANAGER"].includes(role),
    isOwner: ["SUPER_ADMIN", "RESTAURANT_OWNER"].includes(role),
    canSell: role !== "KITCHEN",
    reloadSummary,
    reloadRestaurants,
    selectRestaurant,
    go,
    openOrder: setOpenOrderId,
    sell: (target) => {
      setOpenOrderId(null);
      setSellTarget({ ...target });
      go("sell");
    },
    emailTo: (addresses) => {
      setRecipients(addresses);
      go("emails");
    }
  }), [me, restaurant, restaurants, summary.data, role, reloadSummary, reloadRestaurants, selectRestaurant, go]);

  const badges: Partial<Record<View, number>> = { orders: waiting, bookings: summary.data?.pendingBookings ?? 0 };
  const main = MAIN.filter((item) => allowed.includes(item.view));
  const more = MORE.filter((item) => allowed.includes(item.view));
  const bar: NavItem[] = main.length > 1 ? main : [...more, ...main];
  const extras = main.length > 1 ? more : [];

  return (
    <WorkspaceContext.Provider value={value}>
      <div className="w-app">
        <nav className="w-rail" aria-label="Main">
          <span className="w-rail-logo"><Logo size={52} /></span>
          {bar.map(({ view: target, label, icon: Icon }) => (
            <button key={target} type="button" aria-current={view === target ? "page" : undefined} onClick={() => go(target)}>
              <Icon size={26} aria-hidden="true" />
              <span>{label}</span>
              {badges[target] ? <b className="w-badge" aria-label={`${badges[target]} waiting`}>{badges[target]}</b> : null}
            </button>
          ))}
          <button type="button" className="w-rail-more" aria-current={extras.some((item) => item.view === view) ? "page" : undefined} onClick={() => setMoreOpen(true)}>
            <MoreHorizontal size={26} aria-hidden="true" />
            <span>More</span>
          </button>
        </nav>
        <div className="w-stage">
          {summary.error ? (
            <div className="w-offline" role="alert"><WifiOff size={20} aria-hidden="true" /> {summary.error}</div>
          ) : null}
          {allowed.includes("sell") ? (
            <div hidden={view !== "sell"} className="w-keep">
              <SellView target={sellTarget} clearTarget={() => setSellTarget(null)} />
            </div>
          ) : null}
          {view === "home" ? <HomeView /> : null}
          {view === "orders" ? <OrdersView /> : null}
          {view === "bookings" ? <BookingsView /> : null}
          {view === "tables" ? <TablesView /> : null}
          {view === "kitchen" ? <KitchenView /> : null}
          {view === "menu" ? <MenuView /> : null}
          {view === "customers" ? <CustomersView /> : null}
          {view === "emails" ? <EmailsView recipients={recipients} /> : null}
          {view === "reports" ? <ReportsView /> : null}
          {view === "staff" ? <StaffView /> : null}
          {view === "settings" ? <SettingsView /> : null}
          {view === "clients" ? <ClientsView /> : null}
        </div>
        {moreOpen ? (
          <Sheet title={restaurant.name} onClose={() => setMoreOpen(false)}>
            {restaurants.length > 1 ? (
              <label className="w-field">
                <span className="w-label">Restaurant</span>
                <select className="w-input" value={restaurant.id} onChange={(event) => selectRestaurant(event.target.value)}>
                  {restaurants.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
            ) : null}
            <div className="w-tiles">
              {extras.map(({ view: target, label, hint, icon: Icon }) => (
                <button key={target} type="button" className="w-tile" onClick={() => go(target)}>
                  <Icon size={28} aria-hidden="true" />
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </button>
              ))}
            </div>
            <div className="w-account">
              <div>
                <strong>{me.name}</strong>
                <small>{me.email}</small>
              </div>
              <Btn onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}>
                <Maximize size={20} aria-hidden="true" /> Full screen
              </Btn>
              <Btn onClick={signOut}><LogOut size={20} aria-hidden="true" /> Sign out</Btn>
            </div>
          </Sheet>
        ) : null}
        {openOrderId ? <OrderSheet id={openOrderId} onClose={() => setOpenOrderId(null)} /> : null}
      </div>
    </WorkspaceContext.Provider>
  );
}
