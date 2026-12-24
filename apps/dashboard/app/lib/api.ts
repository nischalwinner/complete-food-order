const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

/** Fired when the session has ended and the person must sign in again. */
export const SIGNED_OUT_EVENT = "signed-out";

type JwtPayload = {
  sub?: string;
  email?: string;
  globalRole?: string;
};

export function getApiBase(): string {
  return API_BASE;
}

/** Browsers can block storage for guest pages shown inside another website. */
function readStored(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  return readStored("demoAccessToken");
}

export function getRefreshToken(): string | null {
  return readStored("demoRefreshToken");
}

export function setAuthTokens(accessToken: string, refreshToken: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("demoAccessToken", accessToken);
  window.localStorage.setItem("demoRefreshToken", refreshToken);
}

export function clearAuthTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("demoAccessToken");
  window.localStorage.removeItem("demoRefreshToken");
}

export function getRoleFromToken(token?: string | null): string | null {
  if (!token) return null;

  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return null;
    const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const decoded = globalThis.atob(padded);
    const parsed = JSON.parse(decoded) as JwtPayload;
    return parsed.globalRole ?? null;
  } catch {
    return null;
  }
}

export function getRoleLandingPath(role?: string | null): string {
  if (!role) return "/login";
  return role === "CUSTOMER" ? "/" : "/dashboard";
}

type RefreshResult = "refreshed" | "rejected" | "unreachable";

let refreshing: Promise<RefreshResult> | null = null;

/** Several requests can expire together. Refresh tokens work once, so they all share one refresh. */
function refreshSession(): Promise<RefreshResult> {
  refreshing ??= requestRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function requestRefresh(): Promise<RefreshResult> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return "rejected";
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken })
    });
    if (res.ok) {
      const data = (await res.json()) as { accessToken: string; refreshToken: string };
      setAuthTokens(data.accessToken, data.refreshToken);
      return "refreshed";
    }
    if (res.status !== 401) return "unreachable";
    // Another tab may have refreshed a moment ago.
    return getRefreshToken() !== refreshToken ? "refreshed" : "rejected";
  } catch {
    return "unreachable";
  }
}

function errorMessage(payload: unknown, status: number): string {
  const message = (payload as { message?: string | string[] } | null)?.message;
  if (Array.isArray(message)) return message.join(" ");
  return message ?? `Something went wrong (${status}). Please try again.`;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  async function request(): Promise<Response> {
    const headers = new Headers(init.headers);
    if (typeof init.body === "string" && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    const accessToken = getAccessToken();
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
    try {
      return await fetch(`${API_BASE}${path}`, { ...init, headers });
    } catch {
      throw new Error("Can't reach the server. Check the connection and try again.");
    }
  }

  let response = await request();
  if (response.status === 401 && getRefreshToken()) {
    const result = await refreshSession();
    if (result === "refreshed") response = await request();
    if (result === "rejected") {
      clearAuthTokens();
      window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    }
  }
  const raw = await response.text();
  let payload: unknown = null;
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = null;
  }
  if (!response.ok) throw new Error(errorMessage(payload, response.status));
  return payload as T;
}

export function send<T>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
