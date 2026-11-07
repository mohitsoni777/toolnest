/** Collects metadata and structure details of a PDF (pdf.js for reading, pdf-lib for fonts and images). */
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { PDFDict as Dict, PDFObject as Obj } from "pdf-lib";
import { getPdfLib } from "@/lib/pdf";
import { decodePermissions, PERMISSION_LABELS } from "@/features/pdf/_shared/pdf-p0-1/security";
import { classifyFont, infoValue, INFO_FIELDS, summarizePageSizes, type FontRow, type SizeGroup } from "./logic";

export interface Structure {
  fonts: FontRow[];
  images: number;
  /** /P permission flags straight from the encryption dictionary, if any. */
  permissions: string[] | null;
}

/** Fonts and images used by the pages (including nested form XObjects). Works on encrypted files too. */
export async function readStructure(bytes: Uint8Array): Promise<Structure> {
  const lib = await getPdfLib();
  const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream, PDFRef, PDFNumber } = lib;
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const ctx = doc.context;
  const fonts = new Map<string, FontRow>();
  const images = new Set<unknown>();
  const visited = new Set<unknown>();
  const nameOf = (o: Obj | undefined) => (o instanceof PDFName ? o.decodeText() : null);

  const fontRow = (f: Dict): FontRow => {
    const subtype = nameOf(f.lookup(PDFName.of("Subtype")));
    let descriptor = f.lookup(PDFName.of("FontDescriptor"));
    if (subtype === "Type0") {
      const desc = f.lookup(PDFName.of("DescendantFonts"));
      const first = desc instanceof PDFArray ? desc.lookup(0) : null;
      descriptor = first instanceof PDFDict ? first.lookup(PDFName.of("FontDescriptor")) : undefined;
    }
    const hasFile = descriptor instanceof PDFDict && ["FontFile", "FontFile2", "FontFile3"].some((k) => Boolean(descriptor.get(PDFName.of(k))));
    return classifyFont(nameOf(f.lookup(PDFName.of("BaseFont"))), subtype, hasFile);
  };

  const visitResources = (res: Obj | undefined, depth: number) => {
    if (!(res instanceof PDFDict) || depth > 12) return;
    const fontDict = res.lookup(PDFName.of("Font"));
    if (fontDict instanceof PDFDict) {
      for (const [, v] of fontDict.entries()) {
        const f = v instanceof PDFRef ? ctx.lookup(v) : v;
        if (f instanceof PDFDict) {
          const row = fontRow(f);
          fonts.set(`${row.name}|${row.type}|${row.embedded}`, row);
        }
      }
    }
    const xobjects = res.lookup(PDFName.of("XObject"));
    if (xobjects instanceof PDFDict) {
      for (const [, v] of xobjects.entries()) {
        const key = v instanceof PDFRef ? v : null;
        if (key && visited.has(key)) continue;
        if (key) visited.add(key);
        const x = v instanceof PDFRef ? ctx.lookup(v) : v;
        if (!(x instanceof PDFRawStream)) continue;
        const sub = nameOf(x.dict.lookup(PDFName.of("Subtype")));
        if (sub === "Image") images.add(key ?? x);
        else if (sub === "Form") visitResources(x.dict.lookup(PDFName.of("Resources")), depth + 1);
      }
    }
  };
  for (const page of doc.getPages()) visitResources(page.node.getInheritableAttribute(PDFName.of("Resources")), 0);

  let permissions: string[] | null = null;
  const enc = ctx.lookup(ctx.trailerInfo.Encrypt);
  if (enc instanceof PDFDict) {
    const p = enc.lookup(PDFName.of("P"));
    const r = enc.lookup(PDFName.of("R"));
    if (p instanceof PDFNumber) {
      const flags = decodePermissions(p.asNumber(), r instanceof PDFNumber ? r.asNumber() : 2);
      permissions = PERMISSION_LABELS.map((l) => `${l.label}: ${flags[l.key] ? "allowed" : "not allowed"}`);
    }
  }
  return {
    fonts: [...fonts.values()].sort((a, b) => a.name.localeCompare(b.name)),
    images: images.size,
    permissions,
  };
}

export interface Overview {
  info: { label: string; value: string }[];
  custom: { label: string; value: string }[];
  version: string;
  linearized: boolean;
  encryptFilter: string | null;
  language: string;
  forms: string;
  signatures: boolean;
  tagged: boolean;
  outlineItems: number;
  attachments: string[];
  pageLabels: boolean;
  layers: number;
  javascript: boolean;
  pageSizes: SizeGroup[];
  xmpFields: { key: string; value: string }[];
  xmpRaw: string | null;
}

function countOutline(items: { items?: unknown[] }[] | null): number {
  if (!items) return 0;
  return items.reduce((n, it) => n + 1 + countOutline((it.items as { items?: unknown[] }[]) ?? []), 0);
}

/** Everything pdf.js can tell about the document. */
export async function readOverview(doc: PDFDocumentProxy, onProgress?: (pct: number) => void): Promise<Overview> {
  const { info: rawInfo, metadata } = await doc.getMetadata();
  const info = rawInfo as Record<string, unknown>;
  const known = new Set(INFO_FIELDS.map((f) => f.key));
  const fields = INFO_FIELDS.map((f) => ({ label: f.label, value: infoValue(f.key, info[f.key]) }));
  // pdf.js v6 returns custom entries as a Map; older versions used a plain object.
  const customRaw = info.Custom;
  const customEntries: [string, unknown][] = customRaw instanceof Map ? [...customRaw.entries()].map(([k, v]) => [String(k), v]) : Object.entries((customRaw ?? {}) as Record<string, unknown>);
  const custom = customEntries
    .filter(([k]) => !known.has(k))
    .map(([k, v]) => ({ label: k, value: infoValue(k, v) }));

  const safe = async <T>(p: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await p;
    } catch {
      return fallback;
    }
  };
  const [outline, attachments, labels, markInfo, js, fieldObjects, ocConfig] = await Promise.all([
    safe(doc.getOutline(), null),
    safe(doc.getAttachments(), null),
    safe(doc.getPageLabels(), null),
    safe(doc.getMarkInfo(), null),
    safe(doc.getJSActions(), null),
    safe(doc.getFieldObjects(), null),
    safe(doc.getOptionalContentConfig(), null),
  ]);

  const sizes: { width: number; height: number }[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    sizes.push({ width: vp.width, height: vp.height });
    page.cleanup();
    if (onProgress && i % 25 === 0) onProgress((i / doc.numPages) * 100);
  }

  let layers = 0;
  if (ocConfig) {
    for (const entry of ocConfig as unknown as Iterable<unknown>) {
      if (entry) layers++;
    }
  }
  const xmpFields: { key: string; value: string }[] = [];
  if (metadata) {
    for (const entry of metadata as unknown as Iterable<[string, unknown]>) {
      const [k, v] = entry;
      const value = Array.isArray(v) ? v.join(", ") : String(v ?? "");
      if (value.trim()) xmpFields.push({ key: k, value });
    }
  }
  const mapSize = (m: unknown) => (m instanceof Map ? m.size : m && typeof m === "object" ? Object.keys(m).length : 0);
  const fieldCount = mapSize(fieldObjects);
  const forms = info.IsXFAPresent ? "XFA form" : info.IsAcroFormPresent ? `Fillable form${fieldCount ? ` (${fieldCount} field${fieldCount === 1 ? "" : "s"})` : ""}` : "None";

  return {
    info: fields,
    custom,
    version: String(info.PDFFormatVersion ?? "unknown"),
    linearized: Boolean(info.IsLinearized),
    encryptFilter: info.EncryptFilterName ? String(info.EncryptFilterName) : null,
    language: info.Language ? String(info.Language) : "",
    forms,
    signatures: Boolean(info.IsSignaturesPresent),
    tagged: Boolean(markInfo?.Marked),
    outlineItems: countOutline(outline as { items?: unknown[] }[] | null),
    attachments: attachments instanceof Map ? [...attachments.keys()].map(String) : attachments ? Object.keys(attachments) : [],
    pageLabels: Boolean(labels && labels.some((l, i) => l !== String(i + 1))),
    layers,
    javascript: mapSize(js) > 0,
    pageSizes: summarizePageSizes(sizes),
    xmpFields,
    xmpRaw: metadata ? String(metadata.getRaw() ?? "") || null : null,
  };
}
