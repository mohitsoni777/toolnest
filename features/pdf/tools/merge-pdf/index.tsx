"use client";

import { FileTool, str, type FieldDef, type FileResult, type ProcessContext, type Values } from "@/components/tool-kit";
import { getPdfLib } from "@/lib/pdf";
import { sanitizeFilename } from "@/lib/files";

const options: FieldDef[] = [
  { type: "text", key: "name", label: "Output file name", default: "merged.pdf", optional: true, width: "full" },
];

async function pageCount(file: File): Promise<string | null> {
  const { PDFDocument } = await getPdfLib();
  try {
    const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
    if (doc.isEncrypted) return "password-protected";
    const n = doc.getPageCount();
    return `${n} page${n === 1 ? "" : "s"}`;
  } catch {
    return "not a readable PDF";
  }
}

async function merge(files: File[], o: Values, ctx: ProcessContext): Promise<FileResult[]> {
  const { PDFDocument } = await getPdfLib();
  const out = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    if (ctx.signal.aborted) throw new Error("Cancelled.");
    const f = files[i];
    ctx.onProgress((i / files.length) * 100, `Adding ${f.name}`);
    let src;
    try {
      src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
    } catch {
      throw new Error(`${f.name} could not be read. It may be damaged or not a PDF.`);
    }
    if (src.isEncrypted) throw new Error(`${f.name} is password-protected. Unlock it first, then merge.`);
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((p) => out.addPage(p));
  }
  ctx.onProgress(95, "Saving");
  const bytes = await out.save();
  const name = sanitizeFilename(str(o, "name") || "merged.pdf");
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return [
    {
      name: name.toLowerCase().endsWith(".pdf") ? name : `${name}.pdf`,
      blob: new Blob([copy.buffer], { type: "application/pdf" }),
      note: `${out.getPageCount()} pages from ${files.length} files`,
    },
  ];
}

export default function MergePdf() {
  return (
    <FileTool
      accept=".pdf,application/pdf"
      multiple
      minFiles={2}
      reorderable
      options={options}
      describeFile={pageCount}
      process={merge}
      actionLabel="Merge PDFs"
      dropLabel="Drop PDF files here or click to choose"
      dropHint="Add two or more PDFs. Use the arrows to set the order."
    />
  );
}
