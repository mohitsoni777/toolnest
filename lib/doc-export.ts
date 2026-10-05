/** Export generated documents as HTML, Word (.doc), Markdown or print. Browser only. */
import { downloadText } from "./download";

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const PRINT_CSS = `
  body { font-family: Georgia, 'Times New Roman', serif; color: #111; line-height: 1.6; max-width: 760px; margin: 40px auto; padding: 0 24px; }
  h1 { font-size: 24px; margin: 0 0 16px; } h2 { font-size: 18px; margin: 24px 0 8px; } h3 { font-size: 15px; margin: 18px 0 6px; }
  p, li { font-size: 13.5px; } table { border-collapse: collapse; width: 100%; margin: 12px 0; }
  th, td { border: 1px solid #ccc; padding: 6px 8px; font-size: 13px; text-align: left; } th { background: #f4f4f4; }
  .muted { color: #666; font-size: 12px; }
  @media print { body { margin: 0; } }
`;

export function htmlDocument(title: string, bodyHtml: string, extraCss = ""): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${PRINT_CSS}${extraCss}</style></head><body>${bodyHtml}</body></html>`;
}

export function downloadHtml(title: string, bodyHtml: string, filename: string): void {
  downloadText(htmlDocument(title, bodyHtml), filename, "text/html;charset=utf-8");
}

/** A .doc file Word opens directly (HTML with Office namespaces). */
export function downloadWord(title: string, bodyHtml: string, filename: string): void {
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${PRINT_CSS}</style></head><body>${bodyHtml}</body></html>`;
  downloadText("﻿" + html, filename.endsWith(".doc") ? filename : `${filename}.doc`, "application/msword");
}

/** Print HTML through a hidden iframe so the page itself is untouched. */
export function printHtml(title: string, bodyHtml: string): void {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) return;
  doc.open();
  doc.write(htmlDocument(title, bodyHtml));
  doc.close();
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 1000);
  }, 250);
}

/** Markdown -> sanitized HTML. */
export async function markdownToHtml(md: string): Promise<string> {
  const [{ marked }, DOMPurify] = await Promise.all([import("marked"), import("dompurify")]);
  const raw = await marked.parse(md, { gfm: true, breaks: false });
  return DOMPurify.default.sanitize(raw);
}

/** Plain text with blank-line paragraphs -> simple HTML. */
export function textToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}
