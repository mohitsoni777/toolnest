"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Button, Spinner } from "@/components/ui";
import { openPdf, renderPage } from "@/lib/pdf";

function RenderedPage({ doc, page, label }: { doc: PDFDocumentProxy | null; page: number; label: string }) {
  const [img, setImg] = useState<{ key: string; url: string } | null>(null);
  const key = `${doc?.fingerprints[0] ?? "none"}:${page}`;
  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    (async () => {
      try {
        const p = await doc.getPage(page + 1);
        const vp = p.getViewport({ scale: 1 });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        // Render at a fixed, generous size so differences in image quality are visible.
        const canvas = await renderPage(p, Math.min(3, (520 * dpr) / vp.width));
        const url = canvas.toDataURL("image/png");
        canvas.width = 0;
        canvas.height = 0;
        if (!cancelled) setImg({ key, url });
      } catch {
        if (!cancelled) setImg({ key, url: "" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doc, page, key]);
  const ready = img && img.key === key ? img : null;
  return (
    <figure className="flex min-w-0 flex-col gap-1.5">
      <figcaption className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{label}</figcaption>
      <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
        {ready?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ready.url} alt={`${label}, page ${page + 1}`} className="h-auto w-full bg-white" />
        ) : ready ? (
          <span className="p-4 text-xs text-zinc-500">This page could not be shown.</span>
        ) : (
          <Spinner />
        )}
      </div>
    </figure>
  );
}

/** Original and compressed version of the same page, side by side. */
export function ComparePreview({ original, result, numPages }: { original: PDFDocumentProxy; result: Uint8Array; numPages: number }) {
  const [page, setPage] = useState(0);
  const [doc, setDoc] = useState<{ bytes: Uint8Array; doc: PDFDocumentProxy } | null>(null);
  useEffect(() => {
    let cancelled = false;
    let opened: PDFDocumentProxy | null = null;
    openPdf(result)
      .then((d) => {
        opened = d;
        if (cancelled) void d.loadingTask.destroy();
        else setDoc({ bytes: result, doc: d });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (opened) void opened.loadingTask.destroy();
    };
  }, [result]);
  const resultDoc = doc && doc.bytes === result ? doc.doc : null;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Compare quality</p>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" icon={<ChevronLeft />} aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)} />
          <span className="min-w-[4.5rem] text-center text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
            Page {page + 1} / {numPages}
          </span>
          <Button size="sm" variant="ghost" icon={<ChevronRight />} aria-label="Next page" disabled={page >= numPages - 1} onClick={() => setPage(page + 1)} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <RenderedPage doc={original} page={page} label="Original" />
        <RenderedPage doc={resultDoc} page={page} label="Compressed" />
      </div>
    </div>
  );
}
