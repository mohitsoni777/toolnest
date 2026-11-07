"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Spinner } from "@/components/ui";
import { renderPage } from "@/lib/pdf";
import { rotatedBounds } from "./geometry";

interface Rendered {
  key: string;
  url: string;
  /** Display size of the unrotated image and of its rotated bounds, in CSS pixels. */
  w: number;
  h: number;
  bw: number;
  bh: number;
}

/**
 * Full-screen preview of one page with previous/next navigation.
 * `rotation(i)` (clockwise degrees) shows pending rotations; `caption(i)` adds a label;
 * `pageAt(i)` maps the shown position to a page of `doc` when pages were reordered.
 */
export function PagePreview({
  doc,
  index,
  count,
  onIndex,
  onClose,
  rotation,
  caption,
  pageAt,
}: {
  doc: PDFDocumentProxy;
  index: number;
  count: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  rotation?: (i: number) => number;
  caption?: (i: number) => string;
  pageAt?: (i: number) => number;
}) {
  const [shown, setShown] = useState<Rendered | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const rot = rotation?.(index) ?? 0;
  const docIndex = pageAt ? pageAt(index) : index;
  const key = `${index}:${docIndex}:${rot}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const page = await doc.getPage(docIndex + 1);
        const vp = page.getViewport({ scale: 1 });
        const maxW = Math.max(200, Math.min(window.innerWidth - 32, 1100));
        const maxH = Math.max(200, window.innerHeight - 140);
        const b = rotatedBounds(vp.width, vp.height, rot);
        const fit = Math.min(maxW / b.width, maxH / b.height);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const canvas = await renderPage(page, Math.max(0.1, fit * dpr));
        const url = canvas.toDataURL("image/jpeg", 0.9);
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
        if (!cancelled) setShown({ key, url, w: vp.width * fit, h: vp.height * fit, bw: b.width * fit, bh: b.height * fit });
      } catch {
        if (!cancelled) setFailed(key);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doc, docIndex, rot, key]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && index < count - 1) onIndex(index + 1);
      else if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [index, count, onIndex, onClose]);

  const ready = shown && shown.key === key ? shown : null;
  const btn =
    "inline-flex size-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-40 [&_svg]:size-5";

  return (
    <div role="dialog" aria-modal="true" aria-label={`Preview of page ${index + 1}`} className="fixed inset-0 z-50 flex flex-col bg-zinc-950/90 backdrop-blur-sm" onClick={onClose}>
      <div className="flex items-center justify-between gap-2 px-4 py-3 text-sm text-white" onClick={(e) => e.stopPropagation()}>
        <span className="font-medium tabular-nums">
          Page {index + 1} of {count}
          {caption ? <span className="ml-2 font-normal text-white/70">{caption(index)}</span> : null}
        </span>
        <div className="flex items-center gap-1.5">
          <button type="button" className={btn} onClick={() => onIndex(index - 1)} disabled={index === 0} aria-label="Previous page">
            <ChevronLeft />
          </button>
          <button type="button" className={btn} onClick={() => onIndex(index + 1)} disabled={index >= count - 1} aria-label="Next page">
            <ChevronRight />
          </button>
          <button type="button" className={btn} onClick={onClose} aria-label="Close preview" autoFocus>
            <X />
          </button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center p-4 pt-0">
        {failed === key ? (
          <p className="text-sm text-white/80">This page could not be shown.</p>
        ) : ready ? (
          <div className="relative" style={{ width: ready.bw, height: ready.bh }} onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ready.url}
              alt={`Page ${index + 1}`}
              className="absolute left-1/2 top-1/2 max-w-none bg-white shadow-2xl"
              style={{ width: ready.w, height: ready.h, transform: `translate(-50%, -50%) rotate(${rot}deg)` }}
            />
          </div>
        ) : (
          <Spinner className="border-white/30 border-t-white" />
        )}
      </div>
    </div>
  );
}
