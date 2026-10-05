"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowDownUp, Eraser, FileUp, Sparkles } from "lucide-react";
import { Alert, Button, Card, CopyButton, DownloadButton, Textarea } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { useDebouncedValue } from "@/hooks/useClient";
import { countLines, countWords } from "@/lib/text";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/cn";
import { FieldsForm, defaultValues, type FieldDef, type Values } from "./fields";

export interface TextResult {
  output: string;
  /** Short status line, e.g. "Removed 12 duplicate lines". */
  info?: string;
  error?: string;
  stats?: { label: string; value: string | number }[];
}

export interface TextToolProps {
  /** Synchronous transform, run live as the user types. */
  transform?: (input: string, options: Values) => string | TextResult;
  /** Async transform (e.g. formatters loaded on demand). Debounced. */
  transformAsync?: (input: string, options: Values) => Promise<string | TextResult>;
  options?: FieldDef[];
  optionsColumns?: 1 | 2;
  inputLabel?: string;
  outputLabel?: string;
  placeholder?: string;
  /** Example input loaded by the "Sample" button. */
  sample?: string;
  mono?: boolean;
  outputFilename?: string;
  outputMime?: string;
  /** Upload accept list; default plain-text types. */
  accept?: string;
  /** Show word/character/line counts. Default true. */
  stats?: boolean;
  storageKey?: string;
  /** Require clicking this button instead of running live. */
  runLabel?: string;
  /** Hide the output box (analysis-only tools that show `renderExtra`/stats). */
  hideOutput?: boolean;
  /** Extra UI below the editors, e.g. an analysis table. */
  renderExtra?: (input: string, options: Values, result: TextResult | null) => ReactNode;
  inputRows?: number;
}

function normalize(r: string | TextResult): TextResult {
  return typeof r === "string" ? { output: r } : r;
}

function Counts({ text }: { text: string }) {
  return (
    <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
      {formatNumber(text.length, { decimals: 0 })} chars · {formatNumber(countWords(text), { decimals: 0 })} words · {formatNumber(countLines(text), { decimals: 0 })} lines
    </span>
  );
}

export function TextTool({
  transform,
  transformAsync,
  options = [],
  optionsColumns = 2,
  inputLabel = "Input",
  outputLabel = "Output",
  placeholder = "Paste or type text here…",
  sample,
  mono = false,
  outputFilename = "output.txt",
  outputMime = "text/plain;charset=utf-8",
  accept = ".txt,.md,.csv,.tsv,.json,.xml,.html,.htm,.css,.js,.ts,.log,.yml,.yaml,.ini,.sql,text/*",
  stats = true,
  storageKey,
  runLabel,
  hideOutput = false,
  renderExtra,
  inputRows = 12,
}: TextToolProps) {
  const optDefaults = useMemo(() => defaultValues(options), [options]);
  const [savedInput, setSavedInput] = useLocalStorageState<string>(`text:${storageKey ?? "none"}:input`, "");
  const [savedOpts, setSavedOpts] = useLocalStorageState<Values>(`text:${storageKey ?? "none"}:opts`, optDefaults);
  const [localInput, setLocalInput] = useState("");
  const [localOpts, setLocalOpts] = useState<Values>(optDefaults);
  const input = storageKey ? savedInput : localInput;
  const setInput = storageKey ? setSavedInput : setLocalInput;
  const opts = storageKey ? { ...optDefaults, ...savedOpts } : localOpts;
  const setOpt = (k: string, v: unknown) =>
    storageKey ? setSavedOpts((p) => ({ ...optDefaults, ...p, [k]: v })) : setLocalOpts((p) => ({ ...p, [k]: v }));

  const [manual, setManual] = useState<TextResult | null>(null);
  const [asyncResult, setAsyncResult] = useState<TextResult | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const optsKey = JSON.stringify(opts);
  const live = !runLabel;

  const syncResult = useMemo<TextResult | null>(() => {
    if (!live || !transform || !input) return null;
    try {
      return normalize(transform(input, opts));
    } catch (e) {
      return { output: "", error: e instanceof Error ? e.message : "Could not process this text." };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, transform, input, optsKey]);

  const debouncedInput = useDebouncedValue(input, 250);
  useEffect(() => {
    if (!live || !transformAsync) return;
    let cancelled = false;
    const id = setTimeout(async () => {
      if (!debouncedInput) {
        if (!cancelled) setAsyncResult(null);
        return;
      }
      try {
        const r = normalize(await transformAsync(debouncedInput, JSON.parse(optsKey) as Values));
        if (!cancelled) setAsyncResult(r);
      } catch (e) {
        if (!cancelled) setAsyncResult({ output: "", error: e instanceof Error ? e.message : "Could not process this text." });
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [live, transformAsync, debouncedInput, optsKey]);

  const result = live ? (transformAsync ? (input ? asyncResult : null) : syncResult) : manual;
  const output = result?.output ?? "";

  const run = async () => {
    try {
      const r = transformAsync ? await transformAsync(input, opts) : transform ? transform(input, opts) : "";
      setManual(normalize(r));
    } catch (e) {
      setManual({ output: "", error: e instanceof Error ? e.message : "Could not process this text." });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {options.length > 0 && (
        <Card>
          <FieldsForm fields={options} values={opts} onChange={setOpt} columns={optionsColumns} />
        </Card>
      )}

      <div className={cn("grid grid-cols-1 gap-4", !hideOutput && "lg:grid-cols-2")}>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{inputLabel}</span>
            <div className="flex flex-wrap gap-1.5">
              {sample && (
                <Button size="sm" variant="ghost" icon={<Sparkles />} onClick={() => setInput(sample)}>
                  Sample
                </Button>
              )}
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70">
                <FileUp className="size-3.5" />
                Upload
                <input
                  type="file"
                  accept={accept}
                  className="sr-only"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    if (f.size > 20 * 1024 * 1024) {
                      setUploadError("That file is larger than 20 MB. Paste a smaller part instead.");
                      return;
                    }
                    setUploadError(null);
                    setInput(await f.text());
                  }}
                />
              </label>
              <Button size="sm" variant="ghost" icon={<Eraser />} disabled={!input} onClick={() => { setInput(""); setManual(null); }}>
                Clear
              </Button>
            </div>
          </div>
          <Textarea
            aria-label={inputLabel}
            mono={mono}
            rows={inputRows}
            value={input}
            placeholder={placeholder}
            onChange={(e) => setInput(e.target.value)}
          />
          {uploadError && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{uploadError}</p>}
          {stats && <Counts text={input} />}
        </div>

        {!hideOutput && (
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{outputLabel}</span>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="ghost" icon={<ArrowDownUp />} disabled={!output} onClick={() => { setInput(output); setManual(null); }}>
                  Use as input
                </Button>
                <CopyButton text={output} disabled={!output} />
                <DownloadButton filename={outputFilename} text={output} mime={outputMime} disabled={!output} />
              </div>
            </div>
            <Textarea aria-label={outputLabel} mono={mono} rows={inputRows} value={output} readOnly placeholder="Result appears here." />
            {stats && <Counts text={output} />}
          </div>
        )}
      </div>

      {runLabel && (
        <div>
          <Button onClick={run} disabled={!input}>
            {runLabel}
          </Button>
        </div>
      )}
      {result?.error && <Alert tone="error">{result.error}</Alert>}
      {result?.info && !result.error && <Alert tone="success">{result.info}</Alert>}
      {result?.stats && result.stats.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {result.stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{s.label}</p>
              <p className="text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{s.value}</p>
            </div>
          ))}
        </div>
      )}
      {renderExtra?.(input, opts, result)}
    </div>
  );
}
