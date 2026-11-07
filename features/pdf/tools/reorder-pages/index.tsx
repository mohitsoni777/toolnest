"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, ChevronsLeft, ChevronsRight, Save } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { baseName, sanitizeFilename } from "@/lib/files";
import { PageCard, SelectionBar } from "@/features/pdf/_shared/pdf-p0-1/page-grid";
import { interleaveHalves, isIdentityOrder, moveSelectedTo, nudgeSelected, oddThenEven, reverseOrder } from "@/features/pdf/_shared/pdf-p0-1/page-ops";
import { PagePreview } from "@/features/pdf/_shared/pdf-p0-1/page-preview";
import { loadEditablePdf, pdfBlob, reorderPagesInPlace, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { pagesLabel } from "@/features/pdf/_shared/pdf-p0-1/ranges";
import { SortablePageGrid } from "@/features/pdf/_shared/pdf-p0-1/sortable-grid";
import { ActionRow, JobStatus, PdfFileGate, ResultPanel, UndoRedo, type OutputFile } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { useHistoryState } from "@/features/pdf/_shared/pdf-p0-1/use-history";
import { useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { usePdfFile, type LoadedPdf, type PdfFileState } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { clickInOrder, isPermutation, moveCaption, movedCount } from "./logic";

function ReorderBody({ loaded, thumbs, sizes }: { loaded: LoadedPdf; thumbs: PdfFileState["thumbs"]; sizes: PdfFileState["sizes"] }) {
  const job = useJob();
  const n = loaded.numPages;
  const identity = Array.from({ length: n }, (_, i) => i);
  const history = useHistoryState<readonly number[]>(identity);
  const order = history.value;
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [anchor, setAnchor] = useState<number | null>(null);
  const [outputs, setOutputs] = useState<OutputFile[]>([]);
  const [preview, setPreview] = useState<number | null>(null);
  const moved = movedCount(order);
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";

  const setOrder = (next: readonly number[]) => {
    history.set(next);
    setOutputs([]);
  };
  const sel = selected.size > 0;

  const save = async () => {
    setOutputs([]);
    const finalOrder = [...order];
    const files = await job.run(async ({ progress }) => {
      if (!isPermutation(finalOrder, n)) throw new Error("The page order is incomplete. Click Original order and try again.");
      progress(10, "Reading the PDF");
      const doc = await loadEditablePdf(loaded.bytes);
      progress(50, "Rearranging pages");
      await reorderPagesInPlace(doc, finalOrder);
      progress(75, "Saving");
      return [{ name: `${base}-reordered.pdf`, blob: pdfBlob(await savePdf(doc)), note: `${pagesLabel(moved)} moved` }];
    });
    if (files) setOutputs(files);
  };

  const card = (page: number, pos: number) => (
    <PageCard
      index={page}
      thumb={thumbs[page] ?? null}
      size={sizes[page] ?? null}
      selected={selected.has(page)}
      ariaLabel={`${moveCaption(page, pos)}${selected.has(page) ? ", selected" : ""}`}
      label={
        <>
          <span>Page {page + 1}</span>
          {page !== pos ? <span className="rounded bg-blue-50 px-1 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">#{pos + 1}</span> : null}
        </>
      }
      onClick={(e) => {
        setSelected(clickInOrder(order, selected, pos, e.shiftKey, anchor));
        setAnchor(pos);
      }}
      onPreview={() => setPreview(pos)}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Quick order</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setOrder(reverseOrder(order))}>
              Reverse
            </Button>
            <Button size="sm" variant="outline" onClick={() => setOrder(oddThenEven(order))} title="Pages in odd positions first, then the even positions">
              Odd then even
            </Button>
            <Button size="sm" variant="outline" onClick={() => setOrder(interleaveHalves(order, false))} title="1st half and 2nd half alternate: 1, n/2+1, 2, n/2+2…">
              Interleave halves
            </Button>
            <Button size="sm" variant="outline" onClick={() => setOrder(interleaveHalves(order, true))} title="For scans made as all fronts, then all backs in reverse order">
              Collate duplex scan
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOrder(identity)} disabled={isIdentityOrder([...order])}>
              Original order
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <SelectionBar total={n} selected={selected} onChange={setSelected} />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">Move selected:</span>
            <Button size="sm" variant="outline" icon={<ChevronsLeft />} disabled={!sel} onClick={() => setOrder(moveSelectedTo(order, selected, "start"))}>
              To start
            </Button>
            <Button size="sm" variant="outline" icon={<ArrowLeft />} disabled={!sel} onClick={() => setOrder(nudgeSelected(order, selected, -1))}>
              Earlier
            </Button>
            <Button size="sm" variant="outline" icon={<ArrowRight />} disabled={!sel} onClick={() => setOrder(nudgeSelected(order, selected, 1))}>
              Later
            </Button>
            <Button size="sm" variant="outline" icon={<ChevronsRight />} disabled={!sel} onClick={() => setOrder(moveSelectedTo(order, selected, "end"))}>
              To end
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <span className="text-xs text-zinc-600 dark:text-zinc-400">
            {moved ? `${pagesLabel(moved)} moved` : "Drag pages to change the order. Dragging a selected page moves the whole selection."}
          </span>
          <UndoRedo canUndo={history.canUndo} canRedo={history.canRedo} onUndo={history.undo} onRedo={history.redo} />
        </div>
      </Card>

      <SortablePageGrid
        ids={order.map(String)}
        selected={new Set([...selected].map(String))}
        onReorder={(next) => setOrder(next.map(Number))}
        renderItem={(id, pos) => card(Number(id), pos)}
        renderOverlay={(id) => (
          <div className="w-28">
            <PageCard index={Number(id)} thumb={thumbs[Number(id)] ?? null} size={sizes[Number(id)] ?? null} selected />
          </div>
        )}
        itemLabel={(id) => `page ${Number(id) + 1}`}
      />

      <ActionRow>
        <Button icon={<Save />} onClick={save} loading={job.busy} disabled={!moved || job.busy}>
          Save new order
        </Button>
        {!moved && <span className="text-xs text-zinc-500 dark:text-zinc-400">Move at least one page first.</span>}
      </ActionRow>
      <JobStatus job={job} />
      <ResultPanel files={outputs} />

      {preview !== null && (
        <PagePreview
          doc={loaded.doc}
          index={preview}
          count={n}
          onIndex={setPreview}
          onClose={() => setPreview(null)}
          pageAt={(pos) => order[pos]}
          caption={(pos) => `original page ${order[pos] + 1}`}
        />
      )}
    </div>
  );
}

export default function ReorderPages() {
  const pdf = usePdfFile();
  return (
    <PdfFileGate pdf={pdf} action="reordered" dropHint="Drag thumbnails to rearrange pages, then save the new order.">
      {(loaded) => <ReorderBody loaded={loaded} thumbs={pdf.thumbs} sizes={pdf.sizes} />}
    </PdfFileGate>
  );
}
