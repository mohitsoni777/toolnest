"use client";

import { useEffect, useState } from "react";
import { useAfterMount } from "@/hooks/useClient";
import { canEncode } from "./canvas";

export interface Size {
  width: number;
  height: number;
}

/**
 * Size of an element, kept current with a ResizeObserver. Returns a callback ref to attach, the
 * size (0 × 0 until the element mounts) and the element itself.
 */
export function useElementSize<T extends HTMLElement>(): [(el: T | null) => void, Size, T | null] {
  const [el, setEl] = useState<T | null>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (!r) return;
      setSize((s) => (s.width === r.width && s.height === r.height ? s : { width: r.width, height: r.height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, size, el];
}

export interface EncodeSupport {
  /** null until checked after mount. */
  webp: boolean | null;
  avif: boolean | null;
}

/** Which optional output formats this browser's canvas can encode. */
export function useEncodeSupport(): EncodeSupport {
  const [s, setS] = useState<EncodeSupport>({ webp: null, avif: null });
  useAfterMount(() => {
    Promise.all([canEncode("webp"), canEncode("avif")]).then(([webp, avif]) => setS({ webp, avif }));
  });
  return s;
}
