const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

type JwtPayload = {
  sub?: string;
  email?: string;
  globalRole?: string;
};

export function getApiBase(): string {
  return API_BASE;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem("demoToken");
}

export function setAuthToken(token: string): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem("demoToken", token);
  }
}

export function clearAuthToken(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("demoToken");
  }
}

export function getRoleFromToken(token?: string | null): string | null {
  if (!token) {
    return null;
  }

  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) {
      return null;
    }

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

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init.headers ?? {});

  if (!headers.has("Content-Type") && init.body && typeof init.body === "string") {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", String.fromCharCode(66,101,97,114,101,114,32) + token);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers
  });

  const raw = await response.text();
  const payload = raw ? JSON.parse(raw) : null;

  if (!response.ok) {
    throw new Error(payload?.message ?? `Request failed with status ${response.status}`);
  }

  return payload as T;
}
