"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "./api";

export type Loaded<T> = { data: T | null; error: string | null; reload: () => Promise<void>; setData: (data: T) => void };

/** Loads a path and keeps it fresh. Slow responses never overwrite newer ones. */
export function useLoad<T>(path: string | null, refreshMs = 0): Loaded<T> {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: string | null }>({ path, data: null, error: null });
  const latest = useRef(0);

  const reload = useCallback(async (): Promise<void> => {
    if (!path) return;
    const request = ++latest.current;
    try {
      const data = await apiFetch<T>(path);
      if (request === latest.current) setState({ path, data, error: null });
    } catch (error) {
      if (request !== latest.current) return;
      const message = error instanceof Error ? error.message : "Couldn't load this.";
      setState((current) => ({ path, data: current.path === path ? current.data : null, error: message }));
    }
  }, [path]);

  const setData = useCallback((data: T): void => {
    latest.current++;
    setState({ path, data, error: null });
  }, [path]);

  useEffect(() => {
    void reload();
    if (!refreshMs) return undefined;
    const refresh = (): void => {
      if (document.visibilityState === "visible") void reload();
    };
    const timer = window.setInterval(refresh, refreshMs);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload, refreshMs]);

  const current = state.path === path;
  return { data: current ? state.data : null, error: current ? state.error : null, reload, setData };
}
