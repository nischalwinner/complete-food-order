"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { getAccessToken, getRoleFromToken, getRoleLandingPath } from "../lib/api";

type AuthGuardProps = {
  children: ReactNode;
  allowedRoles?: string[];
};

export function AuthGuard({ children, allowedRoles }: AuthGuardProps): JSX.Element | null {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const currentToken = getAccessToken();
    setToken(currentToken);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    if (!token) {
      router.replace("/login");
      return;
    }

    const role = getRoleFromToken(token);
    if (allowedRoles && role && !allowedRoles.includes(role)) {
      router.replace(getRoleLandingPath(role));
      return;
    }

    if (allowedRoles && !role) {
      router.replace("/login");
    }
  }, [allowedRoles, mounted, router, token]);

  if (!mounted) {
    return null;
  }

  if (!token) {
    return null;
  }

  const role = getRoleFromToken(token);
  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return null;
  }

  if (allowedRoles && !role) {
    return null;
  }

  return <>{children}</>;
}
