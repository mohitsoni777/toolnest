import { describePageSize } from "@/features/pdf/_shared/pdf-p0-1/geometry";
import { parsePdfDate } from "@/features/pdf/_shared/pdf-p0-1/pdf-date";

export { parsePdfDate, type PdfDate } from "@/features/pdf/_shared/pdf-p0-1/pdf-date";

export interface SizeGroup {
  label: string;
  count: number;
  pages: number[];
}

/** Group page sizes ("A4 portrait · 210 × 297 mm") with the pages that use them (1-based). */
export function summarizePageSizes(sizes: { width: number; height: number }[]): SizeGroup[] {
  const map = new Map<string, SizeGroup>();
  sizes.forEach((s, i) => {
    const label = describePageSize(s.width, s.height);
    const g = map.get(label) ?? { label, count: 0, pages: [] };
    g.count++;
    g.pages.push(i + 1);
    map.set(label, g);
  });
  return [...map.values()].sort((a, b) => b.count - a.count);
}

const STANDARD_14 = new Set([
  "Courier",
  "Courier-Bold",
  "Courier-Oblique",
  "Courier-BoldOblique",
  "Helvetica",
  "Helvetica-Bold",
  "Helvetica-Oblique",
  "Helvetica-BoldOblique",
  "Times-Roman",
  "Times-Bold",
  "Times-Italic",
  "Times-BoldItalic",
  "Symbol",
  "ZapfDingbats",
]);

export interface FontRow {
  name: string;
  type: string;
  embedded: "yes" | "subset" | "no" | "standard";
}

/** Classify a font from its PDF dictionary values. */
export function classifyFont(baseFont: string | null, subtype: string | null, hasFontFile: boolean): FontRow {
  const raw = baseFont ?? (subtype === "Type3" ? "Type 3 font" : "Unnamed font");
  const subset = /^[A-Z]{6}\+/.test(raw);
  const name = subset ? raw.slice(7) : raw;
  const type =
    subtype === "Type0"
      ? "Composite (Type 0)"
      : subtype === "TrueType"
        ? "TrueType"
        : subtype === "Type1"
          ? "Type 1"
          : subtype === "MMType1"
            ? "Multiple Master"
            : subtype === "Type3"
              ? "Type 3"
              : subtype ?? "Unknown";
  let embedded: FontRow["embedded"];
  if (subtype === "Type3") embedded = "yes";
  else if (hasFontFile) embedded = subset ? "subset" : "yes";
  else embedded = STANDARD_14.has(name) ? "standard" : "no";
  return { name, type, embedded };
}

export const EMBEDDED_LABEL: Record<FontRow["embedded"], string> = {
  yes: "Embedded",
  subset: "Embedded subset",
  no: "Not embedded",
  standard: "Standard font (not embedded)",
};

/** Info-dictionary keys in a sensible order with friendly labels. */
export const INFO_FIELDS: { key: string; label: string }[] = [
  { key: "Title", label: "Title" },
  { key: "Author", label: "Author" },
  { key: "Subject", label: "Subject" },
  { key: "Keywords", label: "Keywords" },
  { key: "Creator", label: "Creator (application)" },
  { key: "Producer", label: "Producer (PDF library)" },
  { key: "CreationDate", label: "Created" },
  { key: "ModDate", label: "Modified" },
  { key: "Trapped", label: "Trapped" },
];

/** Readable value for whatever pdf.js returns in the info dictionary. */
export function infoValue(key: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "";
  if (key === "CreationDate" || key === "ModDate") {
    const d = parsePdfDate(String(v));
    return d ? d.display : String(v);
  }
  if (typeof v === "object") {
    const name = (v as { name?: unknown }).name;
    return typeof name === "string" ? name : JSON.stringify(v);
  }
  return String(v).trim();
}

export interface ReportSection {
  title: string;
  rows: { label: string; value: string }[];
}

/** Plain-text export of all sections. */
export function reportToText(fileName: string, sections: ReportSection[]): string {
  const lines = [`PDF metadata: ${fileName}`, ""];
  for (const s of sections) {
    lines.push(s.title, "-".repeat(s.title.length));
    for (const r of s.rows) lines.push(`${r.label}: ${r.value || "—"}`);
    lines.push("");
  }
  return lines.join("\n").trim() + "\n";
}
