"use client";

import { useEffect, useState } from "react";
import { Eraser, Plus } from "lucide-react";
import { Alert, Button, Card, Checkbox, Input, KeyValueList, SectionTitle, Spinner } from "@/components/ui";
import { cn } from "@/lib/cn";
import { baseName, sanitizeFilename } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { parsePdfDate } from "@/features/pdf/_shared/pdf-p0-1/pdf-date";
import { pdfBlob } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { ActionRow, JobStatus, PdfFileGate, ResultPanel, type OutputFile } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { usePdfFile, type LoadedPdf } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { buildPlan, fieldNameProblem, isEditable, isNoop, KEY_LABELS, rowsFromFields, type FieldRow } from "./logic";
import { cleanMetadata, scanMetadata, type MetadataScan } from "./metadata-io";

const prettyValue = (key: string, v: string) => (key === "CreationDate" || key === "ModDate" ? (parsePdfDate(v)?.display ?? v) : v);

interface State {
  bytes: Uint8Array;
  scan: MetadataScan;
  rows: FieldRow[];
}

function CleanBody({ loaded }: { loaded: LoadedPdf }) {
  const job = useJob();
  const [state, setState] = useState<State | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [extras, setExtras] = useState({ xmp: true, pieceInfo: true, thumbnails: true });
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newError, setNewError] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<OutputFile[]>([]);
  const [after, setAfter] = useState<MetadataScan | null>(null);
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";

  useEffect(() => {
    let cancelled = false;
    scanMetadata(loaded.bytes)
      .then((scan) => {
        if (!cancelled) setState({ bytes: loaded.bytes, scan, rows: rowsFromFields(scan.fields) });
      })
      .catch((e: unknown) => {
        if (!cancelled) setScanError(e instanceof Error ? e.message : "The metadata could not be read.");
      });
    return () => {
      cancelled = true;
    };
  }, [loaded.bytes]);

  const current = state && state.bytes === loaded.bytes ? state : null;
  if (scanError) return <Alert tone="error">{scanError}</Alert>;
  if (!current) {
    return (
      <Card className="flex items-center gap-3">
        <Spinner />
        <span className="text-sm text-zinc-600 dark:text-zinc-400">Looking for metadata…</span>
      </Card>
    );
  }

  const { scan, rows } = current;
  const has = { xmp: scan.xmpBytes > 0 || scan.pageMetadata > 0, pieceInfo: scan.pieceInfo > 0, thumbnails: scan.thumbnails > 0 };
  const plan = buildPlan(rows, extras);
  const noop = isNoop(plan, has);
  const setRows = (next: FieldRow[]) => {
    setState({ ...current, rows: next });
    setOutputs([]);
    setAfter(null);
  };
  const patchRow = (i: number, patch: Partial<FieldRow>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const setAll = (remove: boolean) => {
    setRows(rows.map((r) => ({ ...r, remove, value: r.original })).filter((r) => !r.added || !remove));
    setExtras({ xmp: remove, pieceInfo: remove, thumbnails: remove });
  };
  const addField = () => {
    const problem = fieldNameProblem(newKey, rows.map((r) => r.key));
    if (problem) {
      setNewError(problem);
      return;
    }
    if (!newValue.trim()) {
      setNewError("Enter a value for the new field.");
      return;
    }
    setRows([...rows, { key: newKey.trim(), original: "", value: newValue.trim(), remove: false, added: true }]);
    setNewKey("");
    setNewValue("");
    setNewError(null);
  };

  const run = async () => {
    setOutputs([]);
    setAfter(null);
    const p = plan;
    const res = await job.run(async ({ progress }) => {
      progress(20, "Removing metadata");
      const out = await cleanMetadata(loaded.bytes, p);
      progress(80, "Checking the result");
      return { out, check: await scanMetadata(out) };
    });
    if (res) {
      setOutputs([{ name: `${base}-clean.pdf`, blob: pdfBlob(res.out), note: `${p.removeKeys.length} field${p.removeKeys.length === 1 ? "" : "s"} removed` }]);
      setAfter(res.check);
    }
  };

  const extraRows: { key: keyof typeof extras; label: string; detail: string; present: boolean }[] = [
    { key: "xmp", label: "XMP metadata", detail: scan.xmpBytes ? `${formatBytes(scan.xmpBytes)} of XML${scan.pageMetadata ? `, plus ${scan.pageMetadata} page-level block${scan.pageMetadata === 1 ? "" : "s"}` : ""}` : scan.pageMetadata ? `${scan.pageMetadata} page-level block${scan.pageMetadata === 1 ? "" : "s"}` : "none found", present: has.xmp },
    { key: "pieceInfo", label: "Application data (PieceInfo)", detail: scan.pieceInfo ? `found in ${scan.pieceInfo} place${scan.pieceInfo === 1 ? "" : "s"}` : "none found", present: has.pieceInfo },
    { key: "thumbnails", label: "Embedded page thumbnails", detail: scan.thumbnails ? `${scan.thumbnails} thumbnail${scan.thumbnails === 1 ? "" : "s"}` : "none found", present: has.thumbnails },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <SectionTitle
          aside={
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" onClick={() => setAll(true)}>
                Remove all
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setAll(false)}>
                Keep all
              </Button>
            </div>
          }
        >
          Document information
        </SectionTitle>
        {rows.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">This PDF has no document information fields.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {rows.map((r, i) => (
              <li key={r.key} className="grid gap-2 px-3 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center">
                <Checkbox
                  checked={r.remove}
                  onChange={(c) => patchRow(i, { remove: c, value: c ? r.original : r.value })}
                  label={
                    <span className="font-medium">
                      {r.added ? "Remove new field " : "Remove "}
                      <span className="text-zinc-600 dark:text-zinc-400">{KEY_LABELS[r.key] ?? r.key}</span>
                    </span>
                  }
                />
                {r.remove ? (
                  <span className="truncate text-sm text-zinc-400 line-through dark:text-zinc-500" title={r.original}>
                    {prettyValue(r.key, r.original) || "(empty)"}
                  </span>
                ) : isEditable(r.key) ? (
                  <Input aria-label={`New value for ${KEY_LABELS[r.key] ?? r.key}`} value={r.value} onChange={(e) => patchRow(i, { value: e.target.value })} />
                ) : (
                  <span className="truncate text-sm text-zinc-800 dark:text-zinc-200">{prettyValue(r.key, r.original)} (kept)</span>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Add a custom field</p>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
            <Input aria-label="Custom field name" placeholder="Name, e.g. Department" value={newKey} onChange={(e) => setNewKey(e.target.value)} />
            <Input aria-label="Custom field value" placeholder="Value" value={newValue} onChange={(e) => setNewValue(e.target.value)} />
            <Button variant="outline" icon={<Plus />} onClick={addField}>
              Add
            </Button>
          </div>
          {newError && <p className="text-xs text-red-600 dark:text-red-400">{newError}</p>}
        </div>

        <div className="flex flex-col gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          {extraRows.map((x) => (
            <div key={x.key} className="flex flex-wrap items-center justify-between gap-2">
              <Checkbox
                checked={extras[x.key] && x.present}
                disabled={!x.present}
                onChange={(c) => {
                  setExtras((p) => ({ ...p, [x.key]: c }));
                  setOutputs([]);
                  setAfter(null);
                }}
                label={`Remove ${x.label.toLowerCase()}`}
              />
              <span className={cn("text-xs", x.present ? "text-zinc-600 dark:text-zinc-400" : "text-zinc-400")}>{x.detail}</span>
            </div>
          ))}
        </div>
        {has.xmp && !extras.xmp && plan.removeKeys.length > 0 && (
          <Alert tone="warning">The XMP block often repeats the author and title. Keep “Remove XMP metadata” ticked so readers can&apos;t show the old values.</Alert>
        )}
      </Card>

      <ActionRow>
        <Button icon={<Eraser />} onClick={run} loading={job.busy} disabled={noop || job.busy}>
          Remove metadata
        </Button>
        {noop && <span className="text-xs text-zinc-500 dark:text-zinc-400">Nothing to change with the current choices.</span>}
      </ActionRow>
      <JobStatus job={job} />
      <ResultPanel files={outputs}>
        {after && (
          <div className="rounded-lg bg-white/70 p-3 dark:bg-zinc-950/40">
            <p className="mb-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">Checked in the new file:</p>
            {after.fields.length ? (
              <KeyValueList items={after.fields.map((f) => ({ label: KEY_LABELS[f.key] ?? f.key, value: prettyValue(f.key, f.value) || "(empty)" }))} />
            ) : (
              <p className="text-sm text-emerald-700 dark:text-emerald-400">No document information fields remain.</p>
            )}
            <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
              XMP: {after.xmpBytes || after.pageMetadata ? "still present" : "none"} · Application data: {after.pieceInfo ? "still present" : "none"} · Thumbnails: {after.thumbnails ? "still present" : "none"}
            </p>
          </div>
        )}
      </ResultPanel>
    </div>
  );
}

export default function RemovePdfMetadata() {
  const pdf = usePdfFile({ thumbnails: false });
  return (
    <PdfFileGate pdf={pdf} action="cleaned" dropHint="Remove author, dates, XMP and custom fields before you share a PDF.">
      {(loaded) => <CleanBody loaded={loaded} />}
    </PdfFileGate>
  );
}
