"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Spinner } from "@/components/ui";
import { renderPage } from "@/lib/pdf";
import { cn } from "@/lib/cn";
import type { Margins } from "@/features/pdf/_shared/pdf-p0-1/geometry";
import { applyDrag, type Handle } from "./logic";

interface Rendered {
  index: number;
  url: string;
  width: number;
  height: number;
}

const HANDLES: { h: Handle; cls: string; label: string }[] = [
  { h: "nw", cls: "-left-2 -top-2 cursor-nwse-resize", label: "top-left corner" },
  { h: "n", cls: "left-1/2 -top-2 -translate-x-1/2 cursor-ns-resize", label: "top edge" },
  { h: "ne", cls: "-right-2 -top-2 cursor-nesw-resize", label: "top-right corner" },
  { h: "e", cls: "-right-2 top-1/2 -translate-y-1/2 cursor-ew-resize", label: "right edge" },
  { h: "se", cls: "-bottom-2 -right-2 cursor-nwse-resize", label: "bottom-right corner" },
  { h: "s", cls: "-bottom-2 left-1/2 -translate-x-1/2 cursor-ns-resize", label: "bottom edge" },
  { h: "sw", cls: "-bottom-2 -left-2 cursor-nesw-resize", label: "bottom-left corner" },
  { h: "w", cls: "-left-2 top-1/2 -translate-y-1/2 cursor-ew-resize", label: "left edge" },
];

/**
 * Shows one page with a crop box that can be moved and resized with mouse,
 * pen or touch. Margins are in points of the page as readers show it.
 */
export function CropEditor({
  doc,
  pageIndex,
  margins,
  onChange,
  onPageSize,
}: {
  doc: PDFDocumentProxy;
  pageIndex: number;
  margins: Margins;
  onChange: (m: Margins) => void;
  onPageSize: (size: { width: number; height: number }) => void;
}) {
  const [shown, setShown] = useState<Rendered | null>(null);
  const [failed, setFailed] = useState<number | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ handle: Handle; x: number; y: number; start: Margins; scale: number } | null>(null);
  const sizeCb = useRef(onPageSize);
  useEffect(() => {
    sizeCb.current = onPageSize;
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const page = await doc.getPage(pageIndex + 1);
        const vp = page.getViewport({ scale: 1 });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const canvas = await renderPage(page, Math.min(4, (620 * dpr) / vp.width));
        const url = canvas.toDataURL("image/jpeg", 0.85);
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
        if (cancelled) return;
        setShown({ index: pageIndex, url, width: vp.width, height: vp.height });
        sizeCb.current({ width: vp.width, height: vp.height });
      } catch {
        if (!cancelled) setFailed(pageIndex);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doc, pageIndex]);

  const ready = shown && shown.index === pageIndex ? shown : null;
  if (failed === pageIndex) return <p className="text-sm text-red-600 dark:text-red-400">This page could not be shown.</p>;
  if (!ready) {
    return (
      <div className="flex aspect-[3/4] w-full max-w-[560px] items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-900">
        <Spinner />
      </div>
    );
  }

  const W = ready.width;
  const H = ready.height;
  const begin = (e: ReactPointerEvent<HTMLElement>) => {
    const handle = (e.currentTarget.dataset.handle ?? "move") as Handle;
    const box = frameRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { handle, x: e.clientX, y: e.clientY, start: margins, scale: box.width / W };
  };
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d) return;
    onChange(applyDrag(d.start, d.handle, (e.clientX - d.x) / d.scale, (e.clientY - d.y) / d.scale, W, H));
  };
  const end = () => {
    dragRef.current = null;
  };
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;

  return (
    <div ref={frameRef} className="relative w-full max-w-[560px] select-none overflow-hidden rounded-md shadow-md ring-1 ring-black/10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ready.url} alt={`Page ${pageIndex + 1}`} className="block h-auto w-full bg-white" draggable={false} />
      <div
        role="group"
        aria-label="Crop area. Drag to move it, drag the handles to resize, or type exact margins in the fields."
        className="absolute cursor-move touch-none border-2 border-blue-500 shadow-[0_0_0_9999px_rgba(9,9,11,0.45)]"
        style={{ left: pct(margins.left, W), top: pct(margins.top, H), width: pct(W - margins.left - margins.right, W), height: pct(H - margins.top - margins.bottom, H) }}
        data-handle="move"
        onPointerDown={begin}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3" aria-hidden>
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className="border border-white/25" />
          ))}
        </div>
        {HANDLES.map(({ h, cls, label }) => (
          <span
            key={h}
            aria-label={`Resize from the ${label}`}
            className={cn("absolute size-4 touch-none rounded-sm border-2 border-blue-500 bg-white shadow", cls)}
            data-handle={h}
            onPointerDown={begin}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
          />
        ))}
      </div>
    </div>
  );
}
