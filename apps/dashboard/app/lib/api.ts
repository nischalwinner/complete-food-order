const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

type JwtPayload = {
  sub?: string;
  email?: string;
  globalRole?: string;
};

export function getApiBase(): string {
  return API_BASE;
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("demoAccessToken");
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("demoRefreshToken");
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
  switch (role) {
    case "SUPER_ADMIN":
    case "RESTAURANT_OWNER":
      return "/restaurants";
    case "MANAGER":
    case "FOH":
    case "KITCHEN":
    case "DRIVER":
      return "/staff";
    case "CUSTOMER":
      return "/menu";
    default:
      return "/login";
  }
}

async function attemptRefresh(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken })
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data?.accessToken && data?.refreshToken) {
      setAuthTokens(data.accessToken, data.refreshToken);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const accessToken = getAccessToken();
  const headers = new Headers(init.headers ?? {});

  if (!headers.has("Content-Type") && init.body && typeof init.body === "string") {
    headers.set("Content-Type", "application/json");
  }

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  async function doFetch(): Promise<Response> {
    return fetch(`${API_BASE}${path}`, {
      ...init,
      headers
    });
  }
  let response = await doFetch();
  if (response.status === 401) {
    const refreshed = await attemptRefresh();
    if (refreshed) {
      // update header with new token and retry once
      const newToken = getAccessToken();
      if (newToken) headers.set("Authorization", `Bearer ${newToken}`);
      response = await doFetch();
    }
  }
  const raw = await response.text();
  const payload = raw ? JSON.parse(raw) : null;
  if (!response.ok) {
    // if unauthorized after refresh attempt, clear tokens
    if (response.status === 401) clearAuthTokens();
    throw new Error(payload?.message ?? `Request failed with status ${response.status}`);
  }
  return payload as T;
}

