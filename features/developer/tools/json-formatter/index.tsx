"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Eraser, FileUp, Search, Sparkles, Undo2, Wand2, ClipboardPaste, ArrowDownUp } from "lucide-react";
import { Alert, Button, Card, CopyButton, DownloadButton, Input, Kbd, Tabs } from "@/components/ui";
import { FieldsForm, defaultValues, type FieldDef, type Values } from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { copyText } from "@/lib/clipboard";
import { CodeEditor, CodeViewer } from "../../_shared/developer-p0w2-1/code-ui";
import { IssueList, formatIssue } from "../../_shared/developer-p0w2-1/code-tool";
import { JsonTree } from "../../_shared/developer-p0w2-1/json-tree";
import { findMatches } from "../../_shared/developer-p0w2-1/tree-search";
import { useLiveRun } from "../../_shared/developer-p0w2-1/use-live-run";
import type { JsonRunResult } from "../../_shared/developer-p0w2-1/json-tools";
import { formatJson, lineMatches } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "mode",
    label: "Mode",
    default: "beautify",
    options: [
      { value: "beautify", label: "Beautify" },
      { value: "minify", label: "Minify" },
    ],
  },
  {
    type: "select",
    key: "indent",
    label: "Indent",
    default: "2",
    showIf: (v) => v.mode !== "minify",
    options: [
      { value: "2", label: "2 spaces" },
      { value: "3", label: "3 spaces" },
      { value: "4", label: "4 spaces" },
      { value: "tab", label: "Tab" },
    ],
  },
  { type: "toggle", key: "sortKeys", label: "Sort keys A to Z", default: false, width: "full" },
];

const DEFAULTS = defaultValues(options);

const SAMPLE = `{"store":{"name":"Corner Books","open":true,"rating":4.5,"address":{"street":"12 Main St","city":"Springfield","zip":"01101"},"books":[{"title":"Learning JSON","price":12.99,"tags":["json","beginner"],"inStock":true},{"title":"Parsing in Practice","price":24,"tags":["parsing","advanced"],"inStock":false}],"closedOn":null}}`;

const onError = (message: string): JsonRunResult => ({ output: "", error: { message } });

export default function JsonFormatter() {
  const [saved, setSaved] = useLocalStorageState<Values>("dev:json-formatter:opts", DEFAULTS);
  const opts = { ...DEFAULTS, ...saved };
  const optsKey = JSON.stringify(opts);
  const [input, setInput] = useState("");
  const [tab, setTab] = useState<"code" | "tree">("code");
  const [term, setTerm] = useState("");
  const [idx, setIdx] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ before: string; after: string } | null>(null);

  const { shown, fresh, pending, live, source, runNow } = useLiveRun<JsonRunResult>(input, optsKey, formatJson, onError);
  const output = shown?.output ?? "";
  const root = shown?.root;
  const errorLine = fresh && source === input && fresh.error?.line ? fresh.error.line : null;

  const lines = tab === "code" ? lineMatches(output, term) : [];
  const tree = tab === "tree" && root && term ? findMatches(root, term) : null;
  const total = tab === "code" ? lines.length : (tree?.matches.length ?? 0);
  const at = total ? ((idx % total) + total) % total : 0;
  const step = (d: number) => total && setIdx((i) => (((i + d) % total) + total) % total);

  const load = (text: string) => {
    setNote(null);
    setUndo(null);
    setInput(text);
  };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <FieldsForm fields={options} values={opts} onChange={(k, v) => setSaved((p) => ({ ...DEFAULTS, ...p, [k]: v }))} />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">JSON input</span>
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
                Paste
              </Button>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-xs font-medium text-zinc-700 focus-within:ring-2 focus-within:ring-blue-500/50 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70">
                <FileUp className="size-3.5" />
                Upload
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
            label="JSON input"
            value={input}
            onChange={(v) => {
              setInput(v);
              setNote(null);
            }}
            errorLine={errorLine}
            placeholder="Paste JSON here, or drop a .json file onto this box…"
            height={440}
            onRun={runNow}
            onCopyOutput={() => void copyText(output)}
            onDropFile={load}
            onDropError={setNote}
            footer={
              <span className="hidden sm:inline">
                <Kbd>Ctrl/⌘</Kbd> + <Kbd>Enter</Kbd> format now
              </span>
            }
          />
          {note && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{note}</p>}
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Result
              {pending && <span className="ml-2 text-xs font-normal text-zinc-500">Working…</span>}
            </span>
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="ghost" icon={<ArrowDownUp />} disabled={!output} onClick={() => load(output)}>
                Use as input
              </Button>
              <CopyButton text={output} disabled={!output} />
              <DownloadButton filename={opts.mode === "minify" ? "minified.json" : "formatted.json"} text={output} mime="application/json" disabled={!output} />
            </div>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <Tabs
              value={tab}
              onChange={(t) => {
                setTab(t);
                setIdx(0);
              }}
              items={[
                { value: "code", label: "Code" },
                { value: "tree", label: "Tree" },
              ]}
              className="min-w-0 flex-1"
            />
            <div className="flex items-center gap-1">
              <div className="relative">
                <Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" />
                <Input
                  aria-label="Search keys and values"
                  placeholder="Search…"
                  value={term}
                  onChange={(e) => {
                    setTerm(e.target.value);
                    setIdx(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      step(e.shiftKey ? -1 : 1);
                    }
                  }}
                  className="h-8 w-36 pl-8 text-xs sm:w-44"
                />
              </div>
              <Button size="sm" variant="ghost" icon={<ChevronUp />} aria-label="Previous match" disabled={!total} onClick={() => step(-1)} />
              <Button size="sm" variant="ghost" icon={<ChevronDown />} aria-label="Next match" disabled={!total} onClick={() => step(1)} />
              <span aria-live="polite" className="min-w-[4.5rem] text-xs tabular-nums text-zinc-500">
                {term ? (total ? `${at + 1} of ${total}` : "No matches") : ""}
              </span>
            </div>
          </div>
          {tab === "tree" && root && !shown?.error ? (
            <JsonTree root={root} forceOpen={tree?.open} matches={tree?.matches} currentMatch={tree ? at : -1} maxHeight={440} />
          ) : (
            <CodeViewer
              code={output}
              lang="json"
              label={shown?.error ? "Nothing to show" : output ? `${output.split("\n").length.toLocaleString("en-US")} lines` : "Result"}
              searchTerm={tab === "code" ? term : ""}
              focusLine={tab === "code" && lines.length ? lines[at] : null}
              maxHeight={440}
              emptyText={shown?.error ? "Fix the problem below to see the result." : "Your formatted JSON appears here."}
            />
          )}
          {!live && (
            <p className="text-xs text-zinc-500">Large input: press <Kbd>Ctrl/⌘</Kbd> + <Kbd>Enter</Kbd> to format it.</p>
          )}
        </div>
      </div>

      {shown?.error ? (
        <Alert tone="error" title={`Invalid JSON at line ${shown.error.line}, column ${shown.error.column}`}>
          {shown.error.message}
          {shown.error.hint && <span className="mt-1 block text-xs">{shown.error.hint}</span>}
          {shown.snippet && <pre className="mt-2 overflow-x-auto rounded-md bg-white/60 p-2 font-mono text-xs dark:bg-black/30">{shown.snippet}</pre>}
        </Alert>
      ) : (
        shown && <Alert tone="success">Valid JSON. {shown.stats?.map((s) => `${s.label}: ${s.value}`).join(" · ")}</Alert>
      )}
      {shown?.fix && fresh && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            icon={<Wand2 />}
            onClick={() => {
              const before = input;
              load(shown.fix!.text);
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
          <Button variant="outline" size="sm" icon={<Undo2 />} onClick={() => load(undo.before)}>
            Undo fix
          </Button>
          <span className="text-xs text-zinc-600 dark:text-zinc-400">The input was changed by Fix my JSON.</span>
        </div>
      )}
      {shown?.issues && shown.issues.length > 0 && <IssueList issues={shown.issues} />}
      <span className="sr-only" aria-live="polite">
        {shown?.error ? formatIssue(shown.error) : shown ? "Valid JSON" : ""}
      </span>
    </div>
  );
}
