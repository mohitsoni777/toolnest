"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { openPdf, renderPage } from "@/lib/pdf";

/** Size a reader shows for a page (after its /Rotate), in points, plus the /Rotate value. */
export interface PdfPageSize {
  width: number;
  height: number;
  rotate: number;
}

export interface LoadedPdf {
  file: File;
  /** The original file bytes (pdf.js works on its own copy). */
  bytes: Uint8Array;
  doc: PDFDocumentProxy;
  numPages: number;
  /** The file has an /Encrypt dictionary (open password or permission restrictions). */
  encrypted: boolean;
  /** Password used to open it, if one was needed. */
  password?: string;
}

export interface PdfFileState {
  status: "empty" | "loading" | "ready" | "error";
  file: File | null;
  pdf: LoadedPdf | null;
  error: string | null;
  /** Opening failed because the file needs a password (or the one given was wrong). */
  needsPassword: boolean;
  /** JPEG data URLs, filled in progressively. */
  thumbs: (string | null)[];
  sizes: (PdfPageSize | null)[];
}

const EMPTY: PdfFileState = { status: "empty", file: null, pdf: null, error: null, needsPassword: false, thumbs: [], sizes: [] };

export interface UsePdfFileOptions {
  /** Render page thumbnails (default true). */
  thumbnails?: boolean;
  /** Long side of each thumbnail in pixels (default 220). */
  thumbSize?: number;
}

/**
 * Open a PDF with pdf.js and render page thumbnails in the background.
 * Thumbnails and page sizes arrive progressively so big files stay responsive.
 */
export function usePdfFile(opts: UsePdfFileOptions = {}) {
  const thumbnails = opts.thumbnails ?? true;
  const thumbSize = opts.thumbSize ?? 220;
  const [state, setState] = useState<PdfFileState>(EMPTY);
  const tokenRef = useRef(0);
  const docRef = useRef<PDFDocumentProxy | null>(null);

  const release = useCallback(() => {
    tokenRef.current++;
    const d = docRef.current;
    docRef.current = null;
    if (d) void d.loadingTask.destroy().catch(() => undefined);
  }, []);

  const open = useCallback(
    async (file: File, password?: string) => {
      release();
      const token = tokenRef.current;
      setState({ ...EMPTY, status: "loading", file });
      let bytes: Uint8Array;
      let doc: PDFDocumentProxy;
      try {
        bytes = new Uint8Array(await file.arrayBuffer());
        doc = await openPdf(bytes, password);
      } catch (e) {
        if (token !== tokenRef.current) return;
        const message = e instanceof Error ? e.message : "This file could not be opened.";
        setState({ ...EMPTY, status: "error", file, error: message, needsPassword: /password/i.test(message) });
        return;
      }
      if (token !== tokenRef.current) {
        void doc.loadingTask.destroy().catch(() => undefined);
        return;
      }
      docRef.current = doc;
      let encrypted = false;
      try {
        const meta = await doc.getMetadata();
        encrypted = Boolean((meta.info as { EncryptFilterName?: string | null }).EncryptFilterName);
      } catch {
        // metadata is optional
      }
      if (token !== tokenRef.current) return;
      const n = doc.numPages;
      setState({
        status: "ready",
        file,
        error: null,
        needsPassword: false,
        pdf: { file, bytes, doc, numPages: n, encrypted, password },
        thumbs: new Array<string | null>(n).fill(null),
        sizes: new Array<PdfPageSize | null>(n).fill(null),
      });

      let pendingThumbs: [number, string][] = [];
      let pendingSizes: [number, PdfPageSize][] = [];
      let lastFlush = Date.now();
      const flush = () => {
        if (!pendingThumbs.length && !pendingSizes.length) return;
        const t = pendingThumbs;
        const s = pendingSizes;
        pendingThumbs = [];
        pendingSizes = [];
        setState((prev) => {
          if (prev.pdf?.doc !== doc) return prev;
          const thumbs = t.length ? [...prev.thumbs] : prev.thumbs;
          for (const [i, url] of t) thumbs[i] = url;
          const sizes = s.length ? [...prev.sizes] : prev.sizes;
          for (const [i, size] of s) sizes[i] = size;
          return { ...prev, thumbs, sizes };
        });
      };
      for (let i = 0; i < n; i++) {
        if (token !== tokenRef.current) return;
        try {
          const page = await doc.getPage(i + 1);
          const vp = page.getViewport({ scale: 1 });
          pendingSizes.push([i, { width: vp.width, height: vp.height, rotate: page.rotate }]);
          if (thumbnails) {
            const canvas = await renderPage(page, thumbSize / Math.max(vp.width, vp.height, 1));
            pendingThumbs.push([i, canvas.toDataURL("image/jpeg", 0.75)]);
            canvas.width = 0;
            canvas.height = 0;
          }
          page.cleanup();
        } catch {
          // A page that fails to render keeps its placeholder.
        }
        if (Date.now() - lastFlush > 150 || i === 0) {
          flush();
          lastFlush = Date.now();
        }
      }
      if (token === tokenRef.current) flush();
    },
    [release, thumbnails, thumbSize],
  );

  const reset = useCallback(() => {
    release();
    setState(EMPTY);
  }, [release]);

  useEffect(() => release, [release]);

  return { ...state, open, reset };
}
