/**
 * Builders for small PDFs used by the node:test suites of the PDF tools.
 * Only imported by *.test.ts files.
 */
export interface SamplePdfOptions {
  /** Page sizes in points; one page per entry. */
  sizes?: [number, number][];
  /** /Rotate per page. */
  rotations?: number[];
  title?: string;
  author?: string;
  language?: string;
  /** Draw "Page N" on every page. */
  text?: boolean;
}

export async function makeSamplePdf(o: SamplePdfOptions = {}): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, degrees } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const sizes = o.sizes ?? [
    [595.28, 841.89],
    [595.28, 841.89],
    [595.28, 841.89],
  ];
  sizes.forEach(([w, h], i) => {
    const page = doc.addPage([w, h]);
    if (o.text !== false) page.drawText(`Page ${i + 1}`, { x: 40, y: h - 60, size: 18, font });
    const rot = o.rotations?.[i];
    if (rot) page.setRotation(degrees(rot));
  });
  if (o.title) doc.setTitle(o.title);
  if (o.author) doc.setAuthor(o.author);
  if (o.language) doc.setLanguage(o.language);
  return doc.save();
}

/** Read a PDF with pdf.js (the same engine browsers use) to check results independently of pdf-lib. */
export async function readWithPdfjs(bytes: Uint8Array, password?: string) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: bytes.slice(), password, verbosity: 0 }).promise;
  try {
    const meta = await doc.getMetadata();
    const texts: string[] = [];
    const sizes: [number, number][] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const vp = page.getViewport({ scale: 1 });
      sizes.push([Math.round(vp.width * 100) / 100, Math.round(vp.height * 100) / 100]);
      const content = await page.getTextContent();
      texts.push(content.items.map((it) => ("str" in it ? it.str : "")).join(" ").trim());
    }
    const perms = await doc.getPermissions();
    return { numPages: doc.numPages, info: meta.info as Record<string, unknown>, texts, sizes, permissions: perms ? [...perms] : null };
  } finally {
    await doc.loadingTask.destroy();
  }
}
