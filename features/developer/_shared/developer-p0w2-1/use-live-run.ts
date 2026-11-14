"use client";

import { useEffect, useState } from "react";
import { useDebouncedValue } from "@/hooks/useClient";

const LIVE_LIMIT = 1_500_000;

export interface LiveRun<R> {
  /** Latest result for the current input, or the previous one while a new one is computed. */
  shown: R | null;
  /** Result that matches the current input and options exactly. */
  fresh: R | null;
  pending: boolean;
  /** False for very large input: it only runs when runNow is called. */
  live: boolean;
  /** The input text the shown result belongs to. */
  source: string;
  runNow: () => void;
}

/** Runs `run(input, options)` live as the user types (debounced), cancelling stale runs. */
export function useLiveRun<R>(input: string, optsKey: string, run: (input: string, options: Record<string, unknown>) => R | Promise<R>, onError: (message: string) => R): LiveRun<R> {
  const [forced, setForced] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);
  const [state, setState] = useState<{ source: string; optsKey: string; result: R } | null>(null);
  const debounced = useDebouncedValue(input, input.length > 200_000 ? 700 : 220);
  const live = input.length <= LIVE_LIMIT;
  const source = live ? (forced !== null && forced === input ? input : debounced) : (manual ?? "");

  useEffect(() => {
    if (!source.trim()) return;
    let cancelled = false;
    const id = setTimeout(async () => {
      let result: R;
      try {
        result = await run(source, JSON.parse(optsKey) as Record<string, unknown>);
      } catch (e) {
        result = onError(e instanceof Error ? e.message : "This input could not be processed.");
      }
      if (!cancelled) setState({ source, optsKey, result });
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [source, optsKey, run, onError]);

  const hasInput = source.trim() !== "";
  const fresh = hasInput && state && state.source === source && state.optsKey === optsKey ? state.result : null;
  const shown = hasInput ? (fresh ?? state?.result ?? null) : null;
  return {
    shown,
    fresh,
    pending: hasInput && !fresh,
    live,
    source,
    runNow: () => {
      setForced(input);
      setManual(input);
    },
  };
}
