"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, FileIcon, RotateCcw, X } from "lucide-react";
import { Alert, Button, Card, Dropzone, Progress } from "@/components/ui";
import { DownloadButton } from "@/components/ui/actions";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { formatBytes } from "@/lib/format";
import { zipFiles } from "@/lib/zip";
import { FieldsForm, defaultValues, type FieldDef, type Values } from "./fields";

export interface FileResult {
  name: string;
  blob: Blob;
  /** Shown under the file name, e.g. "Saved 62%". */
  note?: string;
}

export interface ProcessContext {
  /** 0–100 plus an optional label like "Page 3 of 10". */
  onProgress: (percent: number, label?: string) => void;
  signal: AbortSignal;
  /** Report a non-fatal problem (e.g. one file in a batch failed); shown next to the results. */
  warn: (message: string) => void;
}

/**
 * Run `fn` on each file, skipping (and warning about) files that fail instead of aborting
 * the whole batch. Throws only when every file failed.
 */
export async function processEachFile(
  files: File[],
  ctx: ProcessContext,
  fn: (file: File, index: number) => Promise<FileResult | FileResult[]>,
): Promise<FileResult[]> {
  const out: FileResult[] = [];
  let lastError = "";
  for (let i = 0; i < files.length; i++) {
    if (ctx.signal.aborted) break;
    ctx.onProgress((i / files.length) * 100, `File ${i + 1} of ${files.length}`);
    try {
      const r = await fn(files[i], i);
      out.push(...(Array.isArray(r) ? r : [r]));
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      ctx.warn(`${files[i].name}: ${lastError}`);
    }
  }
  if (!out.length && lastError) throw new Error(lastError);
  return out;
}

export interface FileToolProps {
  /** <input accept> syntax, e.g. ".pdf,application/pdf". */
  accept: string;
  multiple?: boolean;
  /** Per-file limit. Default 200 MB. */
  maxSizeMB?: number;
  minFiles?: number;
  options?: FieldDef[];
  optionsColumns?: 1 | 2;
  process: (files: File[], options: Values, ctx: ProcessContext) => Promise<FileResult[]>;
  /** Button text, e.g. "Merge PDF". */
  actionLabel: string;
  dropLabel?: ReactNode;
  dropHint?: ReactNode;
  /** Replaces "Files stay on your device." for tools that send files to a server. */
  dropPrivacy?: ReactNode;
  /** Show up/down buttons to change file order (merge tools). */
  reorderable?: boolean;
  /** Async per-file info shown in the list, e.g. "12 pages". */
  describeFile?: (file: File) => Promise<string | null>;
  zipName?: string;
  storageKey?: string;
  /** Extra UI under the options, given the current files (e.g. a page picker). */
  renderOptionsExtra?: (files: File[], options: Values, setOption: (k: string, v: unknown) => void) => ReactNode;
}

function ResultRow({ r }: { r: FileResult }) {
  const isImage = r.blob.type.startsWith("image/");
  const url = useObjectUrl(isImage ? r.blob : null);
  return (
    <li className="flex items-center gap-3 rounded-xl border border-zinc-200 p-2.5 dark:border-zinc-800">
      {isImage && url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-12 shrink-0 rounded-lg bg-zinc-100 object-contain dark:bg-zinc-800" />
      ) : (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500 dark:bg-zinc-800">
          <FileIcon className="size-5" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{r.name}</p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {formatBytes(r.blob.size)}
          {r.note ? ` · ${r.note}` : ""}
        </p>
      </div>
      <DownloadButton filename={r.name} getBlob={() => r.blob} variant="primary" />
    </li>
  );
}

export function FileTool({
  accept,
  multiple = false,
  maxSizeMB = 200,
  minFiles = 1,
  options = [],
  optionsColumns = 2,
  process,
  actionLabel,
  dropLabel,
  dropHint,
  dropPrivacy,
  reorderable = false,
  describeFile,
  zipName = "toolnest-files.zip",
  storageKey,
  renderOptionsExtra,
}: FileToolProps) {
  const optDefaults = useMemo(() => defaultValues(options), [options]);
  const [savedOpts, setSavedOpts] = useLocalStorageState<Values>(`file:${storageKey ?? "none"}:opts`, optDefaults);
  const [localOpts, setLocalOpts] = useState<Values>(optDefaults);
  const opts = storageKey ? { ...optDefaults, ...savedOpts } : localOpts;
  const setOpt = (k: string, v: unknown) =>
    storageKey ? setSavedOpts((p) => ({ ...optDefaults, ...p, [k]: v })) : setLocalOpts((p) => ({ ...p, [k]: v }));

  const [files, setFiles] = useState<File[]>([]);
  const [info, setInfo] = useState<Map<File, string | null>>(new Map());
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ pct: number; label?: string } | null>(null);
  const [results, setResults] = useState<FileResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!describeFile) return;
    let cancelled = false;
    (async () => {
      for (const f of files) {
        try {
          const d = await describeFile(f);
          if (!cancelled) setInfo((m) => new Map(m).set(f, d));
        } catch {
          if (!cancelled) setInfo((m) => new Map(m).set(f, null));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [files, describeFile]);

  const addFiles = (incoming: File[]) => {
    setResults([]);
    setError(null);
    setFiles((prev) => (multiple ? [...prev, ...incoming] : incoming.slice(0, 1)));
  };

  const move = (i: number, d: -1 | 1) =>
    setFiles((prev) => {
      const next = [...prev];
      const j = i + d;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const run = async () => {
    setError(null);
    setWarnings([]);
    setResults([]);
    setBusy(true);
    setProgress({ pct: 0 });
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      const out = await process(files, opts, {
        onProgress: (pct, label) => setProgress({ pct, label }),
        signal: ac.signal,
        warn: (m) => setWarnings((w) => [...w, m]),
      });
      if (!ac.signal.aborted) setResults(out);
    } catch (e) {
      if (!ac.signal.aborted) setError(e instanceof Error ? e.message : "Something went wrong while processing the files.");
    } finally {
      setBusy(false);
      setProgress(null);
      abortRef.current = null;
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {files.length === 0 || multiple ? (
        <Dropzone
          accept={accept}
          multiple={multiple}
          maxSizeMB={maxSizeMB}
          onFiles={addFiles}
          label={dropLabel}
          hint={dropHint}
          privacyNote={dropPrivacy}
          compact={files.length > 0}
          disabled={busy}
        />
      ) : null}

      {files.length > 0 && (
        <Card padded={false}>
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {files.map((f, i) => (
              <li key={`${f.name}-${f.size}-${i}`} className="flex items-center gap-3 px-3 py-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{f.name}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {formatBytes(f.size)}
                    {info.get(f) ? ` · ${info.get(f)}` : ""}
                  </p>
                </div>
                {reorderable && files.length > 1 && (
                  <>
                    <Button size="sm" variant="ghost" aria-label="Move up" icon={<ArrowUp />} disabled={i === 0 || busy} onClick={() => move(i, -1)} />
                    <Button size="sm" variant="ghost" aria-label="Move down" icon={<ArrowDown />} disabled={i === files.length - 1 || busy} onClick={() => move(i, 1)} />
                  </>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Remove ${f.name}`}
                  icon={<X />}
                  disabled={busy}
                  onClick={() => {
                    setResults([]);
                    setFiles((prev) => prev.filter((_, j) => j !== i));
                  }}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {files.length > 0 && (options.length > 0 || renderOptionsExtra) && (
        <Card>
          {options.length > 0 && <FieldsForm fields={options} values={opts} onChange={setOpt} columns={optionsColumns} />}
          {renderOptionsExtra && <div className={options.length ? "mt-4" : ""}>{renderOptionsExtra(files, opts, setOpt)}</div>}
        </Card>
      )}

      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={run} loading={busy} disabled={files.length < minFiles}>
            {actionLabel}
          </Button>
          {busy && (
            <Button variant="outline" onClick={() => abortRef.current?.abort()}>
              Cancel
            </Button>
          )}
          {!busy && (
            <Button
              variant="ghost"
              icon={<RotateCcw />}
              onClick={() => {
                setFiles([]);
                setResults([]);
                setError(null);
              }}
            >
              Start over
            </Button>
          )}
          {files.length < minFiles && (
            <span className="text-xs text-zinc-500">Add at least {minFiles} files.</span>
          )}
        </div>
      )}

      {progress && <Progress value={progress.pct} label={progress.label ?? "Working…"} />}
      {error && <Alert tone="error">{error}</Alert>}
      {warnings.length > 0 && (
        <Alert tone="warning">
          {warnings.length === 1 ? "1 file was skipped:" : `${warnings.length} files were skipped:`}
          <ul className="mt-1 list-disc pl-5">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </Alert>
      )}

      {results.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {results.length === 1 ? "Your file is ready" : `${results.length} files are ready`}
            </p>
            {results.length > 1 && (
              <DownloadButton
                filename={zipName}
                label="Download all (.zip)"
                variant="primary"
                getBlob={() => zipFiles(results.map((r) => ({ name: r.name, data: r.blob })))}
              />
            )}
          </div>
          <ul className="flex flex-col gap-2">
            {results.map((r, i) => (
              <ResultRow key={`${r.name}-${i}`} r={r} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
