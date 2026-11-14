"use client";

import { useState, type ReactNode } from "react";
import { ArrowDownUp, Eraser, FileUp, Sparkles, Undo2, Wand2, ClipboardPaste, Play } from "lucide-react";
import { Alert, Button, Card, CopyButton, DownloadButton, Kbd } from "@/components/ui";
import { FieldsForm, defaultValues, type FieldDef, type Values } from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { copyText } from "@/lib/clipboard";
import { CodeEditor, CodeViewer } from "./code-ui";
import { useLiveRun } from "./use-live-run";
import type { Lang } from "./highlight";
import type { CodeIssue, CodeResult } from "./types";

export type { CodeIssue, CodeResult };

export interface CodeToolProps {
  storageKey: string;
  options?: FieldDef[];
  inputLabel?: string;
  outputLabel?: string;
  outputLang: Lang | ((o: Values) => Lang);
  sample: string;
  run: (input: string, o: Values) => CodeResult | Promise<CodeResult>;
  outputFilename: string | ((o: Values) => string);
  outputMime?: string;
  accept?: string;
  actionLabel?: string;
  placeholder?: string;
  foldable?: boolean;
  inputHeight?: number;
  /** Extra content under the status area. */
  renderExtra?: (ctx: { input: string; result: CodeResult | null; opts: Values; setInput: (s: string) => void }) => ReactNode;
  /** Message shown when the input is empty. */
  idleHint?: string;
}

const onRunError = (message: string): CodeResult => ({ output: "", error: { message } });

export function formatIssue(i: CodeIssue): string {
  const where = i.line ? `Line ${i.line}${i.column ? `, column ${i.column}` : ""}: ` : "";
  return `${where}${i.message}`;
}

export function IssueList({ issues }: { issues: CodeIssue[] }) {
  if (!issues.length) return null;
  return (
    <ul className="flex flex-col gap-1.5">
      {issues.slice(0, 50).map((i, k) => (
        <li key={k}>
          <Alert tone={i.severity === "error" ? "error" : i.severity === "info" ? "info" : "warning"}>
            {formatIssue(i)}
            {i.hint ? <span className="block text-xs opacity-80">{i.hint}</span> : null}
          </Alert>
        </li>
      ))}
      {issues.length > 50 && <li className="text-xs text-zinc-500">…and {issues.length - 50} more.</li>}
    </ul>
  );
}

export function CodeTool({
  storageKey,
  options = [],
  inputLabel = "Input",
  outputLabel = "Output",
  outputLang,
  sample,
  run,
  outputFilename,
  outputMime = "text/plain;charset=utf-8",
  accept = ".txt,.json,.xml,.html,.htm,.css,.scss,.less,.yaml,.yml,.svg,.js,text/*",
  actionLabel = "Run",
  placeholder = "Paste or type here, or drop a file onto this box…",
  foldable = true,
  inputHeight = 380,
  renderExtra,
  idleHint = "Paste something on the left to see the result.",
}: CodeToolProps) {
  const defaults = defaultValues(options);
  const [savedOpts, setSavedOpts] = useLocalStorageState<Values>(`dev:${storageKey}:opts`, defaults);
  const opts: Values = { ...defaults, ...savedOpts };
  const optsKey = JSON.stringify(opts);

  const [input, setInput] = useState("");
  const [undo, setUndo] = useState<{ before: string; after: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const { shown, fresh, pending, live, source, runNow } = useLiveRun<CodeResult>(input, optsKey, run, onRunError);
  const output = shown?.output ?? "";
  const current = fresh && source === input;
  const errorLine = current && fresh?.error?.line ? fresh.error.line : null;

  const setOpt = (k: string, v: unknown) => setSavedOpts((p) => ({ ...defaults, ...p, [k]: v }));
  const filename = shown?.filename ?? (typeof outputFilename === "function" ? outputFilename(opts) : outputFilename);

  const loadText = (text: string) => {
    setMessage(null);
    setUndo(null);
    setInput(text);
  };

  return (
    <div className="flex flex-col gap-4">
      {options.length > 0 && (
        <Card>
          <FieldsForm fields={options} values={opts} onChange={setOpt} columns={2} />
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{inputLabel}</span>
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="ghost" icon={<Sparkles />} onClick={() => loadText(sample)}>
                Sample
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={<ClipboardPaste />}
                onClick={async () => {
                  try {
                    loadText(await navigator.clipboard.readText());
                  } catch {
                    setMessage("Your browser did not allow reading the clipboard. Press Ctrl+V (or Cmd+V) in the box instead.");
                  }
                }}
              >
                Paste
              </Button>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-xs font-medium text-zinc-700 focus-within:ring-2 focus-within:ring-blue-500/50 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70">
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
                    if (f.size > 20 * 1024 * 1024) return setMessage("That file is larger than 20 MB. Paste a smaller part instead.");
                    loadText(await f.text());
                  }}
                />
              </label>
              <Button size="sm" variant="ghost" icon={<Eraser />} disabled={!input} onClick={() => loadText("")}>
                Clear
              </Button>
            </div>
          </div>
          <CodeEditor
            label={inputLabel}
            value={input}
            onChange={(v) => {
              setInput(v);
              setMessage(null);
            }}
            errorLine={errorLine}
            placeholder={placeholder}
            height={inputHeight}
            onRun={runNow}
            onCopyOutput={() => void copyText(output)}
            onDropFile={(text) => loadText(text)}
            onDropError={setMessage}
            footer={
              <span className="hidden sm:inline">
                <Kbd>Ctrl/⌘</Kbd> + <Kbd>Enter</Kbd> {actionLabel.toLowerCase()} · <Kbd>Ctrl/⌘</Kbd> + <Kbd>Shift</Kbd> + <Kbd>Enter</Kbd> copy result
              </span>
            }
          />
          {message && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{message}</p>}
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              {outputLabel}
              {pending && <span className="ml-2 text-xs font-normal text-zinc-500">Working…</span>}
            </span>
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="ghost" icon={<ArrowDownUp />} disabled={!output} onClick={() => loadText(output)}>
                Use as input
              </Button>
              <CopyButton text={output} disabled={!output} />
              <DownloadButton filename={filename} text={output} mime={outputMime} disabled={!output} />
            </div>
          </div>
          <CodeViewer
            code={output}
            lang={shown?.outputLang ?? (typeof outputLang === "function" ? outputLang(opts) : outputLang)}
            label={shown?.error ? "Nothing to show" : shown ? `${output.split("\n").length.toLocaleString("en-US")} lines` : outputLabel}
            maxHeight={inputHeight}
            foldable={foldable}
            errorLine={null}
            emptyText={shown?.error ? "Fix the problem below to see the result." : idleHint}
          />
          {!live && (
            <div>
              <Button size="sm" icon={<Play />} onClick={runNow}>
                {actionLabel} now
              </Button>
              <span className="ml-2 text-xs text-zinc-500">Large input: it only runs when you ask.</span>
            </div>
          )}
        </div>
      </div>

      {shown?.error && (
        <Alert tone="error" title={shown.error.line ? `${actionLabel} failed at line ${shown.error.line}${shown.error.column ? `, column ${shown.error.column}` : ""}` : `${actionLabel} failed`}>
          {shown.error.message}
          {shown.error.hint && <span className="mt-1 block text-xs">{shown.error.hint}</span>}
          {shown.snippet && <pre className="mt-2 overflow-x-auto rounded-md bg-white/60 p-2 font-mono text-xs dark:bg-black/30">{shown.snippet}</pre>}
        </Alert>
      )}
      {shown?.fix && fresh && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            icon={<Wand2 />}
            onClick={() => {
              const before = input;
              loadText(shown.fix!.text);
              setUndo({ before, after: shown.fix!.text });
            }}
          >
            {shown.fix.label}
          </Button>
          {shown.fix.note && <span className="text-xs text-zinc-600 dark:text-zinc-400">{shown.fix.note}</span>}
        </div>
      )}
      {undo && input === undo.after && (
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" icon={<Undo2 />} onClick={() => loadText(undo.before)}>
            Undo fix
          </Button>
          <span className="text-xs text-zinc-600 dark:text-zinc-400">The input was changed by an automatic fix.</span>
        </div>
      )}
      {shown?.info && !shown.error && <Alert tone="success">{shown.info}</Alert>}
      {shown?.issues && shown.issues.length > 0 && <IssueList issues={shown.issues} />}
      {shown?.stats && shown.stats.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {shown.stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{s.label}</p>
              <p className="text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{s.value}</p>
            </div>
          ))}
        </div>
      )}
      {renderExtra?.({ input, result: shown, opts, setInput: loadText })}
      <span className="sr-only" aria-live="polite">
        {shown?.error ? formatIssue(shown.error) : shown ? "Result updated" : ""}
      </span>
    </div>
  );
}
