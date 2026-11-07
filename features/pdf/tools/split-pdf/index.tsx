"use client";

import { useState } from "react";
import { Scissors } from "lucide-react";
import { Alert, Button, Card, Field, Input, NumberInput, Segmented } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { cn } from "@/lib/cn";
import { baseName, sanitizeFilename } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { PageGrid } from "@/features/pdf/_shared/pdf-p0-1/page-grid";
import { PagePreview } from "@/features/pdf/_shared/pdf-p0-1/page-preview";
import { copyPagesToNewDoc, loadEditablePdf, pdfBlob, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { pagesLabel } from "@/features/pdf/_shared/pdf-p0-1/ranges";
import { ActionRow, JobStatus, PdfFileGate, ResultPanel, type OutputFile } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { nextTick, throwIfAborted, useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { usePdfFile, type LoadedPdf, type PdfFileState } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { chunkGroups, defaultRanges, describeGroup, everyPageGroups, partFileName, planBySize, rangeGroups, toggleSplitAt, type SplitMode } from "./logic";

const MODES: { value: SplitMode; label: string }[] = [
  { value: "every", label: "Every page" },
  { value: "chunks", label: "Every N pages" },
  { value: "ranges", label: "Custom ranges" },
  { value: "size", label: "By file size" },
];

const PART_COLORS = ["bg-blue-600", "bg-emerald-600", "bg-amber-500", "bg-violet-600", "bg-rose-600", "bg-cyan-600"];

interface Settings {
  mode: SplitMode;
  chunk: number | null;
  maxMb: number | null;
}
const DEFAULTS: Settings = { mode: "ranges", chunk: 2, maxMb: 5 };

function SplitBody({ loaded, thumbs, sizes }: { loaded: LoadedPdf; thumbs: PdfFileState["thumbs"]; sizes: PdfFileState["sizes"] }) {
  const job = useJob();
  const [saved, setSaved] = useLocalStorageState<Settings>("pdf-split:settings", DEFAULTS);
  const s = { ...DEFAULTS, ...saved };
  const set = (patch: Partial<Settings>) => setSaved((p) => ({ ...DEFAULTS, ...p, ...patch }));
  const n = loaded.numPages;
  const [ranges, setRanges] = useState(() => defaultRanges(n));
  const [outputs, setOutputs] = useState<OutputFile[]>([]);
  const [preview, setPreview] = useState<number | null>(null);

  let groups: number[][] | null = null;
  let planError: string | null = null;
  if (s.mode !== "size") {
    try {
      groups = s.mode === "every" ? everyPageGroups(n) : s.mode === "chunks" ? chunkGroups(n, s.chunk ?? 0) : rangeGroups(ranges, n);
    } catch (e) {
      planError = e instanceof Error ? e.message : "Check the split settings.";
    }
  }
  const partsOf = new Map<number, number[]>();
  groups?.forEach((g, gi) =>
    g.forEach((p) => {
      const list = partsOf.get(p - 1) ?? [];
      list.push(gi);
      partsOf.set(p - 1, list);
    }),
  );
  const maxBytes = (s.maxMb ?? 0) * 1024 * 1024;
  const sizeError = s.mode === "size" && !(maxBytes > 0) ? "Enter a maximum size greater than zero." : null;
  const canSplit = n > 1 && !planError && !sizeError && !job.busy;

  const split = async () => {
    setOutputs([]);
    const files = await job.run(async ({ signal, progress }) => {
      const src = await loadEditablePdf(loaded.bytes);
      const base = sanitizeFilename(baseName(loaded.file.name)) || "document";
      const out: OutputFile[] = [];
      if (s.mode === "size") {
        const plan = await planBySize(
          n,
          maxBytes,
          async (first, last) => {
            throwIfAborted(signal);
            progress(((first - 1) / n) * 100, `Fitting pages ${first}–${last} into a part`);
            const doc = await copyPagesToNewDoc(src, Array.from({ length: last - first + 1 }, (_, i) => first - 1 + i));
            const bytes = await savePdf(doc);
            await nextTick();
            return bytes;
          },
          (b) => b.length,
        );
        plan.forEach((p, i) =>
          out.push({
            name: partFileName(base, "size", i, plan.length, p.pages),
            blob: pdfBlob(p.result),
            note: `${describeGroup(p.pages)}${p.oversized ? " · over the limit on its own" : ""}`,
          }),
        );
      } else {
        if (!groups) throw new Error(planError ?? "Check the split settings.");
        for (let i = 0; i < groups.length; i++) {
          throwIfAborted(signal);
          progress((i / groups.length) * 100, `Creating file ${i + 1} of ${groups.length}`);
          const doc = await copyPagesToNewDoc(src, groups[i].map((p) => p - 1));
          out.push({ name: partFileName(base, s.mode, i, groups.length, groups[i]), blob: pdfBlob(await savePdf(doc)), note: describeGroup(groups[i]) });
          await nextTick();
        }
      }
      return out;
    });
    if (files) setOutputs(files);
  };

  const partLabel = (i: number) => {
    const parts = partsOf.get(i);
    if (s.mode === "size") return "";
    if (!parts?.length) return "not included";
    return parts.length === 1 ? `part ${parts[0] + 1}` : `parts ${parts.map((p) => p + 1).join(", ")}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <Field label="Split method">
          <Segmented<SplitMode> aria-label="Split method" value={s.mode} onChange={(mode) => set({ mode })} options={MODES} />
        </Field>
        {s.mode === "every" && <p className="text-sm text-zinc-600 dark:text-zinc-400">Every page becomes its own PDF ({pagesLabel(n)} → {n} files).</p>}
        {s.mode === "chunks" && (
          <Field label="Pages per file" htmlFor="split-chunk" hint="The last file gets whatever pages are left." error={planError}>
            <NumberInput id="split-chunk" className="max-w-[12rem]" value={s.chunk} onChange={(chunk) => set({ chunk })} min={1} max={n} suffix="pages" allowNegative={false} />
          </Field>
        )}
        {s.mode === "ranges" && (
          <Field
            label="Page ranges"
            htmlFor="split-ranges"
            hint="Each comma-separated range becomes one PDF, e.g. 1-3, 4-8, 9-. Click a page below to start a new part there."
            error={planError}
          >
            <Input id="split-ranges" value={ranges} onChange={(e) => setRanges(e.target.value)} spellCheck={false} autoComplete="off" aria-invalid={planError ? true : undefined} />
          </Field>
        )}
        {s.mode === "size" && (
          <Field
            label="Maximum size per file"
            htmlFor="split-size"
            hint={`The original is ${formatBytes(loaded.file.size)}. Parts are filled with as many pages as fit under the limit.`}
            error={sizeError}
          >
            <NumberInput id="split-size" className="max-w-[12rem]" value={s.maxMb} onChange={(maxMb) => set({ maxMb })} min={0.1} step={0.5} suffix="MB" allowNegative={false} />
          </Field>
        )}
        {n === 1 && <Alert tone="info">This PDF has only one page, so there is nothing to split.</Alert>}
        {groups && groups.length > 0 && n > 1 && (
          <div>
            <p className="mb-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Creates {groups.length} file{groups.length === 1 ? "" : "s"}
              {groups.length === 1 && groups[0].length === n ? " (the whole document, unchanged)" : ""}
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {groups.slice(0, 40).map((g, i) => (
                <li key={i} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-900">
                  <span className={cn("size-2.5 rounded-full", PART_COLORS[i % PART_COLORS.length])} aria-hidden />
                  <span className="font-medium">#{i + 1}</span>
                  <span className="text-zinc-500 dark:text-zinc-400">{describeGroup(g)}</span>
                </li>
              ))}
              {groups.length > 40 && <li className="px-2 py-1 text-xs text-zinc-500">+{groups.length - 40} more</li>}
            </ul>
          </div>
        )}
        {s.mode === "size" && maxBytes > 0 && loaded.file.size <= maxBytes && (
          <Alert tone="info">The whole file is already under {formatBytes(maxBytes)}, so it will most likely stay one part.</Alert>
        )}
      </Card>

      <PageGrid
        count={n}
        thumbs={thumbs}
        sizes={sizes}
        onPreview={setPreview}
        onPageClick={s.mode === "ranges" ? (i) => setRanges(toggleSplitAt(groups, n, i + 1)) : undefined}
        ariaLabel={(i) => `Page ${i + 1}${partLabel(i) ? `, ${partLabel(i)}` : ""}${s.mode === "ranges" ? ". Activate to start or remove a split here" : ""}`}
        label={(i) => (
          <>
            <span>Page {i + 1}</span>
            {partLabel(i) === "not included" && <span className="text-zinc-400">skipped</span>}
          </>
        )}
        badge={(i) => {
          const parts = partsOf.get(i);
          if (!parts?.length) return s.mode === "ranges" ? <span className="absolute inset-0 bg-white/60 dark:bg-zinc-950/60" aria-hidden /> : null;
          const startsHere = groups?.[parts[0]]?.[0] === i + 1;
          return (
            <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1">
              {parts.slice(0, 2).map((p) => (
                <span key={p} className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-sm", PART_COLORS[p % PART_COLORS.length])}>
                  #{p + 1}
                </span>
              ))}
              {startsHere && i > 0 && s.mode === "ranges" && <Scissors className="size-3.5 text-zinc-700 dark:text-zinc-200" aria-hidden />}
            </span>
          );
        }}
      />

      <ActionRow>
        <Button icon={<Scissors />} onClick={split} loading={job.busy} disabled={!canSplit}>
          Split PDF
        </Button>
      </ActionRow>
      <JobStatus job={job} />
      <ResultPanel files={outputs} zipName={`${sanitizeFilename(baseName(loaded.file.name)) || "document"}-split.zip`} />

      {preview !== null && (
        <PagePreview doc={loaded.doc} index={preview} count={n} onIndex={setPreview} onClose={() => setPreview(null)} caption={(i) => partLabel(i)} />
      )}
    </div>
  );
}

export default function SplitPdf() {
  const pdf = usePdfFile();
  return (
    <PdfFileGate pdf={pdf} action="split" dropHint="Split by page, every N pages, custom ranges or file size. Nothing is uploaded.">
      {(loaded) => <SplitBody loaded={loaded} thumbs={pdf.thumbs} sizes={pdf.sizes} />}
    </PdfFileGate>
  );
}
