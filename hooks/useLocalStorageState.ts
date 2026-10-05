"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";

const PREFIX = "toolnest:";
const listeners = new Set<() => void>();

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

/**
 * State that survives reloads (localStorage). SSR-safe: the server and the first
 * client render use `initial`, then the saved value appears.
 */
export function useLocalStorageState<T>(
  key: string,
  initial: T,
): [T, (next: T | ((prev: T) => T)) => void, () => void] {
  const [init] = useState(initial);
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  );
  const value = useMemo<T>(() => {
    if (raw === null) return init;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return init;
    }
  }, [raw, init]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      let prev = init;
      const current = readRaw(key);
      if (current !== null) {
        try {
          prev = JSON.parse(current) as T;
        } catch {
          prev = init;
        }
      }
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      try {
        window.localStorage.setItem(PREFIX + key, JSON.stringify(v));
      } catch {
        // storage full or blocked; keep going without persistence
      }
      listeners.forEach((l) => l());
    },
    [key, init],
  );

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(PREFIX + key);
    } catch {
      // ignore
    }
    listeners.forEach((l) => l());
  }, [key]);

  return [value, set, reset];
}
