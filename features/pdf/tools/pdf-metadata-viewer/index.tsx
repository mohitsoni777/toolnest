"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Alert, Card, CodeBlock, KeyValueList, SectionTitle, SimpleTable, Spinner, Stat, StatGrid } from "@/components/ui";
import { CopyButton, DownloadButton } from "@/components/ui/actions";
import { baseName, sanitizeFilename } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { formatPageRanges } from "@/features/pdf/_shared/pdf-p0-1/ranges";
import { PdfFileGate } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { usePdfFile, type LoadedPdf } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { readOverview, readStructure, type Overview, type Structure } from "./analyze";
import { EMBEDDED_LABEL, reportToText, type ReportSection } from "./logic";

interface Analysis {
  doc: LoadedPdf["doc"];
  overview: Overview;
  structure: Structure | null;
}

const yesNo = (b: boolean) => (b ? "Yes" : "No");
const REMOVE_METADATA_PATH = "/pdf/remove-pdf-metadata";

function buildSections(loaded: LoadedPdf, a: Analysis): ReportSection[] {
  const o = a.overview;
  const s = a.structure;
  const props: { label: string; value: string }[] = [
    { label: "File name", value: loaded.file.name },
    { label: "File size", value: formatBytes(loaded.file.size) },
    { label: "PDF version", value: o.version },
    { label: "Pages", value: String(loaded.numPages) },
    { label: "Encrypted", value: o.encryptFilter ? `Yes (${o.encryptFilter} security${loaded.password ? ", needs a password to open" : ", opens without a password"})` : "No" },
    { label: "Tagged PDF (accessibility)", value: yesNo(o.tagged) },
    { label: "Fast web view (linearized)", value: yesNo(o.linearized) },
    { label: "Language", value: o.language },
    { label: "Forms", value: o.forms },
    { label: "Digital signatures", value: o.signatures ? "Present" : "None" },
    { label: "JavaScript", value: o.javascript ? "Present" : "None" },
    { label: "Attachments", value: o.attachments.length ? `${o.attachments.length}: ${o.attachments.join(", ")}` : "None" },
    { label: "Bookmarks", value: o.outlineItems ? `${o.outlineItems}` : "None" },
    { label: "Custom page labels", value: yesNo(o.pageLabels) },
    { label: "Layers", value: o.layers ? `${o.layers}` : "None" },
    { label: "Images used on pages", value: s ? String(s.images) : "Unknown" },
    { label: "Fonts", value: s ? String(s.fonts.length) : "Unknown" },
  ];
  const sections: ReportSection[] = [
    { title: "Document information", rows: o.info },
    ...(o.custom.length ? [{ title: "Custom fields", rows: o.custom }] : []),
    { title: "Document properties", rows: props },
  ];
  if (s?.permissions) sections.push({ title: "Permissions", rows: s.permissions.map((p) => ({ label: p.split(":")[0], value: p.split(": ")[1] ?? "" })) });
  sections.push({ title: "Page sizes", rows: o.pageSizes.map((g) => ({ label: g.label, value: `${g.count} page${g.count === 1 ? "" : "s"} (${formatPageRanges(g.pages)})` })) });
  if (s?.fonts.length) sections.push({ title: "Fonts", rows: s.fonts.map((f) => ({ label: f.name, value: `${f.type}, ${EMBEDDED_LABEL[f.embedded].toLowerCase()}` })) });
  if (o.xmpFields.length) sections.push({ title: "XMP metadata", rows: o.xmpFields.map((f) => ({ label: f.key, value: f.value })) });
  return sections;
}

function shown(v: string): ReactNode {
  return v ? v : <span className="font-normal text-zinc-400 dark:text-zinc-500">Not set</span>;
}

function MetadataBody({ loaded }: { loaded: LoadedPdf }) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<{ doc: LoadedPdf["doc"]; message: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const overview = await readOverview(loaded.doc);
        let structure: Structure | null = null;
        try {
          structure = await readStructure(loaded.bytes);
        } catch {
          // Fonts and images are extras; the rest is still useful.
        }
        if (!cancelled) setAnalysis({ doc: loaded.doc, overview, structure });
      } catch (e) {
        if (!cancelled) setError({ doc: loaded.doc, message: e instanceof Error ? e.message : "The document details could not be read." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loaded.doc, loaded.bytes]);

  const a = analysis && analysis.doc === loaded.doc ? analysis : null;
  if (error && error.doc === loaded.doc) return <Alert tone="error">{error.message}</Alert>;
  if (!a) {
    return (
      <Card className="flex items-center gap-3">
        <Spinner />
        <span className="text-sm text-zinc-600 dark:text-zinc-400">Reading document details…</span>
      </Card>
    );
  }

  const o = a.overview;
  const sections = buildSections(loaded, a);
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";
  const text = reportToText(loaded.file.name, sections);
  const json = () =>
    JSON.stringify(
      {
        file: { name: loaded.file.name, size: loaded.file.size, pages: loaded.numPages, pdfVersion: o.version },
        info: Object.fromEntries(o.info.map((r) => [r.label, r.value])),
        custom: Object.fromEntries(o.custom.map((r) => [r.label, r.value])),
        sections: sections.map((s) => ({ title: s.title, values: Object.fromEntries(s.rows.map((r) => [r.label, r.value])) })),
        fonts: a.structure?.fonts ?? null,
        xmp: o.xmpRaw,
      },
      null,
      2,
    );
  const filled = o.info.filter((r) => r.value).length;

  return (
    <div className="flex flex-col gap-4">
      <StatGrid className="lg:grid-cols-4">
        <Stat label="Pages" value={loaded.numPages} highlight />
        <Stat label="PDF version" value={o.version} />
        <Stat label="File size" value={formatBytes(loaded.file.size)} />
        <Stat label="Page size" value={o.pageSizes[0]?.label.split(" · ")[0] ?? "—"} hint={o.pageSizes.length > 1 ? `${o.pageSizes.length} different sizes` : o.pageSizes[0]?.label.split(" · ")[1]} />
      </StatGrid>

      <div className="flex flex-wrap items-center gap-2">
        <CopyButton text={text} label="Copy report" />
        <DownloadButton filename={`${base}-metadata.txt`} text={text} label="Download .txt" />
        <DownloadButton filename={`${base}-metadata.json`} text={json} mime="application/json" label="Download JSON" />
        {o.xmpRaw ? <DownloadButton filename={`${base}-xmp.xml`} text={o.xmpRaw} mime="application/xml" label="Download XMP" /> : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle aside={<span className="text-xs text-zinc-500">{filled} of {o.info.length} set</span>}>Document information</SectionTitle>
          <KeyValueList items={o.info.map((r) => ({ label: r.label, value: shown(r.value) }))} />
          {o.custom.length > 0 && (
            <>
              <SectionTitle className="mt-4">Custom fields</SectionTitle>
              <KeyValueList items={o.custom.map((r) => ({ label: r.label, value: shown(r.value) }))} />
            </>
          )}
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            Want to clear or change these? Use{" "}
            <a href={REMOVE_METADATA_PATH} className="font-medium underline underline-offset-2">
              Remove PDF Metadata
            </a>
            .
          </p>
        </Card>
        <Card>
          <SectionTitle>Document properties</SectionTitle>
          <KeyValueList items={(sections.find((s) => s.title === "Document properties")?.rows ?? []).map((r) => ({ label: r.label, value: shown(r.value) }))} />
          {a.structure?.permissions && (
            <>
              <SectionTitle className="mt-4">Permissions</SectionTitle>
              <ul className="flex flex-col gap-1 text-sm">
                {a.structure.permissions.map((p) => (
                  <li key={p} className={p.endsWith("not allowed") ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}>
                    {p}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <Card>
        <SectionTitle>Page sizes</SectionTitle>
        <SimpleTable headers={["Size", "Pages", "Page numbers"]} align={["left", "right", "left"]} rows={o.pageSizes.map((g) => [g.label, g.count, formatPageRanges(g.pages)])} maxHeight={280} />
      </Card>

      <Card>
        <SectionTitle>Fonts</SectionTitle>
        {a.structure ? (
          <SimpleTable
            headers={["Font", "Type", "Embedding"]}
            rows={a.structure.fonts.map((f) => [f.name, f.type, <span key="e" className={f.embedded === "no" ? "text-amber-700 dark:text-amber-400" : undefined}>{EMBEDDED_LABEL[f.embedded]}</span>])}
            emptyText="No fonts are used (the pages contain only images or graphics)."
            maxHeight={320}
          />
        ) : (
          <p className="text-sm text-zinc-500">The font list could not be read for this file.</p>
        )}
      </Card>

      <Card>
        <SectionTitle>XMP metadata</SectionTitle>
        {o.xmpFields.length ? (
          <SimpleTable headers={["Property", "Value"]} rows={o.xmpFields.map((f) => [f.key, f.value])} maxHeight={320} />
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">This PDF has no XMP metadata.</p>
        )}
        {o.xmpRaw ? (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-medium text-zinc-700 dark:text-zinc-300">Show raw XMP (XML)</summary>
            <CodeBlock className="mt-2" code={o.xmpRaw} wrap maxHeight={360} />
          </details>
        ) : null}
      </Card>
    </div>
  );
}

export default function PdfMetadataViewer() {
  const pdf = usePdfFile({ thumbnails: false });
  return (
    <PdfFileGate pdf={pdf} editable={false} dropHint="See title, author, producer, dates, fonts, XMP and security details.">
      {(loaded) => <MetadataBody loaded={loaded} />}
    </PdfFileGate>
  );
}
