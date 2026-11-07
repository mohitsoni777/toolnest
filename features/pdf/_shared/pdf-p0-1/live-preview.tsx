"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PDFDocument, PDFPage } from "pdf-lib";
import { Button, Spinner } from "@/components/ui";
import { getPdfLib, openPdf, renderPage } from "@/lib/pdf";

const sources = new WeakMap<Uint8Array, Promise<PDFDocument>>();

/** Parse the source PDF once per file and reuse it for every preview. */
function sourceDoc(bytes: Uint8Array): Promise<PDFDocument> {
  let p = sources.get(bytes);
  if (!p) {
    p = getPdfLib().then(({ PDFDocument }) => PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }));
    sources.set(bytes, p);
  }
  return p;
}

/**
 * Shows one page of the PDF with an edit applied (page numbers, watermark…).
 * The edit runs on a one-page copy, debounced, whenever `version` changes.
 */
export function LivePreview({
  bytes,
  numPages,
  page,
  onPage,
  version,
  apply,
  width = 480,
}: {
  bytes: Uint8Array;
  numPages: number;
  page: number;
  onPage: (page: number) => void;
  /** Changes whenever the edit's settings change. */
  version: string;
  apply: (doc: PDFDocument, page: PDFPage, pageIndex: number) => Promise<void>;
  width?: number;
}) {
  const [img, setImg] = useState<{ key: string; url: string; ratio: number } | null>(null);
  const [error, setError] = useState<{ key: string; message: string } | null>(null);
  const applyRef = useRef(apply);
  useEffect(() => {
    applyRef.current = apply;
  });
  const key = `${page}|${version}`;

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { PDFDocument } = await getPdfLib();
        const src = await sourceDoc(bytes);
        const doc = await PDFDocument.create();
        const [copy] = await doc.copyPages(src, [page]);
        doc.addPage(copy);
        await applyRef.current(doc, doc.getPage(0), page);
        const out = await doc.save();
        const pdf = await openPdf(out);
        try {
          const p = await pdf.getPage(1);
          const vp = p.getViewport({ scale: 1 });
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const canvas = await renderPage(p, (width * dpr) / vp.width);
          const url = canvas.toDataURL("image/jpeg", 0.85);
          canvas.width = 0;
          canvas.height = 0;
          if (!cancelled) {
            setImg({ key, url, ratio: vp.height / vp.width });
            setError(null);
          }
        } finally {
          void pdf.loadingTask.destroy().catch(() => undefined);
        }
      } catch (e) {
        if (!cancelled) setError({ key, message: e instanceof Error ? e.message : "The preview could not be created." });
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [bytes, page, key, width]);

  const stale = !img || img.key !== key;
  const failed = error && error.key === key ? error.message : null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Preview</span>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" icon={<ChevronLeft />} aria-label="Previous page" disabled={page === 0} onClick={() => onPage(page - 1)} />
          <span className="min-w-[4.5rem] text-center text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
            Page {page + 1} / {numPages}
          </span>
          <Button size="sm" variant="ghost" icon={<ChevronRight />} aria-label="Next page" disabled={page >= numPages - 1} onClick={() => onPage(page + 1)} />
        </div>
      </div>
      <div className="relative flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 p-3 dark:border-zinc-800 dark:bg-zinc-900">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.url} alt={`Preview of page ${page + 1}`} className="h-auto w-full max-w-full bg-white shadow-md" style={{ maxWidth: width }} />
        ) : null}
        {stale && !failed && (
          <span className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 shadow dark:bg-zinc-900/90">
            <Spinner className="size-4" />
          </span>
        )}
        {failed && <p className="absolute inset-x-3 bottom-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800 dark:bg-red-950/70 dark:text-red-200">{failed}</p>}
      </div>
    </div>
  );
}
