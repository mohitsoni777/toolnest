/** Font choices for text drawn onto PDFs (page numbers, watermarks). */
import type { PDFDocument, PDFFont } from "pdf-lib";

export type FontChoice =
  | "Helvetica"
  | "Helvetica-Bold"
  | "Helvetica-Oblique"
  | "Times-Roman"
  | "Times-Bold"
  | "Times-Italic"
  | "Courier"
  | "Courier-Bold"
  | "custom";

export const FONT_OPTIONS: { value: FontChoice; label: string }[] = [
  { value: "Helvetica", label: "Helvetica (sans-serif)" },
  { value: "Helvetica-Bold", label: "Helvetica Bold" },
  { value: "Helvetica-Oblique", label: "Helvetica Italic" },
  { value: "Times-Roman", label: "Times (serif)" },
  { value: "Times-Bold", label: "Times Bold" },
  { value: "Times-Italic", label: "Times Italic" },
  { value: "Courier", label: "Courier (monospace)" },
  { value: "Courier-Bold", label: "Courier Bold" },
  { value: "custom", label: "Upload a font (.ttf / .otf)…" },
];

const STANDARD = new Set<string>(FONT_OPTIONS.filter((f) => f.value !== "custom").map((f) => f.value));

export function isFontChoice(v: string): v is FontChoice {
  return v === "custom" || STANDARD.has(v);
}

/** Characters beyond printable Latin-1 that the WinAnsi encoding of the built-in fonts can still draw. */
const WIN_ANSI_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";

/** Characters the built-in PDF fonts cannot draw (they only cover Western European text). */
export function unsupportedStandardChars(text: string): string[] {
  const bad = new Set<string>();
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    if ((c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WIN_ANSI_EXTRA.includes(ch)) continue;
    bad.add(ch);
  }
  return [...bad];
}

/**
 * Embed the chosen font. Built-in fonts need no file; "custom" embeds the
 * uploaded TrueType/OpenType bytes (subset, so only used glyphs are stored).
 */
export async function embedFontChoice(doc: PDFDocument, choice: FontChoice, customFont?: Uint8Array | null): Promise<PDFFont> {
  if (choice === "custom") {
    if (!customFont) throw new Error("Upload a .ttf or .otf font file, or pick one of the built-in fonts.");
    const fontkit = (await import("@pdf-lib/fontkit")).default;
    doc.registerFontkit(fontkit);
    try {
      return await doc.embedFont(customFont, { subset: true });
    } catch {
      throw new Error("This font file could not be used. Try another .ttf or .otf file (WOFF and web-font kits are not supported).");
    }
  }
  return doc.embedFont(choice);
}

/** Readable error for text the chosen font can't draw, or null when everything is drawable. */
export function fontCoverageError(text: string, choice: FontChoice): string | null {
  if (choice === "custom") return null;
  const bad = unsupportedStandardChars(text);
  if (bad.length === 0) return null;
  const shown = bad.slice(0, 6).join(" ");
  return `The built-in fonts can't draw ${shown}${bad.length > 6 ? " …" : ""}. Choose “Upload a font” and pick a .ttf/.otf font that supports these characters.`;
}
