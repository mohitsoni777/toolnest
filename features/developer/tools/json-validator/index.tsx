"use client";

import { useState } from "react";
import { CheckCircle2, ClipboardPaste, Eraser, FileUp, Sparkles, Undo2, Wand2, XCircle } from "lucide-react";
import { Alert, Button, Card, CopyButton, DownloadButton, KeyValueList, Kbd, Segmented, SectionTitle } from "@/components/ui";
import { CodeEditor } from "../../_shared/developer-p0w2-1/code-ui";
import { IssueList } from "../../_shared/developer-p0w2-1/code-tool";
import { useLiveRun } from "../../_shared/developer-p0w2-1/use-live-run";
import { formatSize } from "../../_shared/developer-p0w2-1/text-utils";
import { reportToJson, reportToMarkdown, reportToText, validateJson, type ValidationReport } from "./logic";

type Format = "text" | "markdown" | "json";
const FORMATS = [
  { value: "text", label: "Text" },
  { value: "markdown", label: "Markdown" },
  { value: "json", label: "JSON" },
] as const;
const EXT: Record<Format, { ext: string; mime: string }> = {
  text: { ext: "txt", mime: "text/plain;charset=utf-8" },
  markdown: { ext: "md", mime: "text/markdown;charset=utf-8" },
  json: { ext: "json", mime: "application/json" },
};

const SAMPLE = `{
  "name": "Ada Lovelace",
  "born": 1815,
  "fields": ["mathematics", "computing"],
  "notes": {
    "published": true
    "city": "London"
  }
}`;

const run = (input: string) => validateJson(input);
const onError = (message: string): ValidationReport => ({
  valid: false,
  bytes: 0,
  lines: 0,
  error: { message, line: 1, column: 1, snippet: "" },
  warnings: [],
});

function makeReport(r: ValidationReport, format: Format, when: Date): string {
  return format === "markdown" ? reportToMarkdown(r, when) : format === "json" ? reportToJson(r, when) : reportToText(r, when);
}

export default function JsonValidator() {
  const [input, setInput] = useState("");
  const [format, setFormat] = useState<Format>("text");
  const [note, setNote] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ before: string; after: string } | null>(null);
  const { shown: report, fresh, pending, runNow, source } = useLiveRun<ValidationReport>(input, "{}", run, onError);

  const load = (text: string) => {
    setNote(null);
    setUndo(null);
    setInput(text);
  };
  const errorLine = fresh && source === input && fresh.error ? fresh.error.line : null;
  const s = report?.stats;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">JSON to check</span>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="ghost" icon={<Sparkles />} onClick={() => load(SAMPLE)}>
            Sample
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<ClipboardPaste />}
            onClick={async () => {
              try {
                load(await navigator.clipboard.readText());
              } catch {
                setNote("Your browser did not allow reading the clipboard. Press Ctrl+V (or Cmd+V) in the box instead.");
              }
            }}
          >
            Paste JSON
          </Button>
          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-xs font-medium text-zinc-700 focus-within:ring-2 focus-within:ring-blue-500/50 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70">
            <FileUp className="size-3.5" />
            Upload file
            <input
              type="file"
              accept=".json,.txt,.geojson,application/json,text/*"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                if (f.size > 20 * 1024 * 1024) return setNote("That file is larger than 20 MB. Paste a smaller part instead.");
                load(await f.text());
              }}
            />
          </label>
          <Button size="sm" variant="ghost" icon={<Eraser />} disabled={!input} onClick={() => load("")}>
            Clear
          </Button>
        </div>
      </div>

      <CodeEditor
        label="JSON to check"
        value={input}
        onChange={(v) => {
          setInput(v);
          setNote(null);
        }}
        errorLine={errorLine}
        placeholder="Paste JSON here, or drop a .json file onto this box…"
        height={360}
        onRun={runNow}
        onDropFile={load}
        onDropError={setNote}
        footer={
          <span className="hidden sm:inline">
            <Kbd>Ctrl/⌘</Kbd> + <Kbd>Enter</Kbd> validate now
          </span>
        }
      />
      {note && <p role="alert" className="-mt-2 text-xs text-red-600 dark:text-red-400">{note}</p>}

      {!report ? (
        <Card className="text-sm text-zinc-600 dark:text-zinc-400">Paste or drop JSON above. The result appears here as you type.</Card>
      ) : (
        <div className="flex flex-col gap-4" aria-busy={pending}>
          <div
            role="status"
            className={
              report.valid
                ? "flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
                : "flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            }
          >
            {report.valid ? <CheckCircle2 className="size-6 shrink-0" aria-hidden /> : <XCircle className="mt-0.5 size-6 shrink-0" aria-hidden />}
            <div className="min-w-0">
              <p className="text-base font-semibold">
                {report.valid ? "Valid JSON" : `Invalid JSON at line ${report.error?.line}, column ${report.error?.column}`}
                {pending && <span className="ml-2 text-xs font-normal opacity-70">Checking…</span>}
              </p>
              {report.valid ? (
                <p className="text-sm opacity-90">
                  {report.rootType} · {formatSize(report.bytes)} · {report.lines.toLocaleString("en-US")} {report.lines === 1 ? "line" : "lines"}
                  {report.warnings.length ? ` · ${report.warnings.length} ${report.warnings.length === 1 ? "warning" : "warnings"}` : ""}
                </p>
              ) : (
                <>
                  <p className="text-sm">{report.error?.message}</p>
                  {report.error?.hint && <p className="mt-1 text-xs opacity-90">{report.error.hint}</p>}
                </>
              )}
            </div>
          </div>

          {!report.valid && report.error && (
            <Card>
              <SectionTitle>Where it breaks</SectionTitle>
              <pre className="overflow-x-auto rounded-lg bg-zinc-50 p-3 font-mono text-xs leading-relaxed text-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">{report.error.snippet}</pre>
              {report.fix && fresh && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button
                    icon={<Wand2 />}
                    onClick={() => {
                      const before = input;
                      load(report.fix!.text);
                      setUndo({ before, after: report.fix!.text });
                    }}
                  >
                    Fix my JSON
                  </Button>
                  <span className="text-xs text-zinc-600 dark:text-zinc-400">
                    {report.fix.method === "jsonrepair" ? "Repairs quotes, commas, comments and cut-off text. Check the result before you rely on it." : "Converted from JSON5 syntax to strict JSON."}
                  </span>
                </div>
              )}
              {!report.fix && <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-400">This text is too damaged to repair automatically. Fix the line shown above and check again.</p>}
            </Card>
          )}
          {undo && input === undo.after && (
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" icon={<Undo2 />} onClick={() => load(undo.before)}>
                Undo fix
              </Button>
              <span className="text-xs text-zinc-600 dark:text-zinc-400">The input was changed by Fix my JSON.</span>
            </div>
          )}

          {report.valid && s && (
            <Card>
              <SectionTitle>What is in this JSON</SectionTitle>
              <KeyValueList
                items={[
                  { label: "Root type", value: report.rootType },
                  { label: "Size", value: `${formatSize(report.bytes)} (${report.bytes.toLocaleString("en-US")} bytes)` },
                  { label: "Maximum depth", value: s.depth },
                  { label: "Objects · arrays · keys", value: `${s.objects} · ${s.arrays} · ${s.keys}` },
                  { label: "Strings · numbers", value: `${s.strings} · ${s.numbers}` },
                  { label: "Booleans · nulls", value: `${s.booleans} · ${s.nulls}` },
                ]}
              />
            </Card>
          )}
          {report.warnings.length > 0 && (
            <IssueList issues={report.warnings.map((w) => ({ severity: "warning" as const, message: w.message, line: w.line, column: w.column }))} />
          )}
          {report.valid && report.warnings.length === 0 && <Alert tone="success">No duplicate keys and no numbers that lose precision.</Alert>}

          <Card>
            <SectionTitle>Report</SectionTitle>
            <div className="flex flex-wrap items-center gap-3">
              <Segmented aria-label="Report format" size="sm" value={format} onChange={setFormat} options={FORMATS} />
              <CopyButton text={() => makeReport(report, format, new Date())} label="Copy report" />
              <DownloadButton filename={`json-validation-report.${EXT[format].ext}`} text={() => makeReport(report, format, new Date())} mime={EXT[format].mime} label="Download report" />
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
