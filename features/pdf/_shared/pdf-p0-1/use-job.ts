"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface JobContext {
  signal: AbortSignal;
  /** 0–100 and an optional label like "Page 3 of 10". */
  progress: (pct: number, label?: string) => void;
}

/** Throw when the user pressed Cancel. */
export function throwIfAborted(signal: AbortSignal): void {
  if (signal.aborted) throw new Error("Cancelled.");
}

/** Let the browser paint between heavy steps. */
export const nextTick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Runs one long task at a time with progress, cancel and a readable error. */
export function useJob() {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ pct: number; label?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async <T>(fn: (ctx: JobContext) => Promise<T>): Promise<T | undefined> => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setBusy(true);
    setError(null);
    setProgress({ pct: 0 });
    try {
      const out = await fn({ signal: ac.signal, progress: (pct, label) => setProgress({ pct, label }) });
      return ac.signal.aborted ? undefined : out;
    } catch (e) {
      if (!ac.signal.aborted) setError(e instanceof Error ? e.message : "Something went wrong while processing the file.");
      return undefined;
    } finally {
      if (abortRef.current === ac) {
        abortRef.current = null;
        setBusy(false);
        setProgress(null);
      }
    }
  }, []);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setProgress(null);
  }, []);

  const abortOnUnmount = useCallback(() => abortRef.current?.abort(), []);
  useEffect(() => abortOnUnmount, [abortOnUnmount]);

  return { busy, progress, error, setError, run, cancel };
}

export type Job = ReturnType<typeof useJob>;
