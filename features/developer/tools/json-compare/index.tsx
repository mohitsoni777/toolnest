"use client";

import { useState } from "react";
import { ArrowLeftRight, ClipboardPaste, Eraser, FileUp, Sparkles } from "lucide-react";
import { Alert, Badge, Button, Card, CopyButton, DownloadButton, Segmented, SimpleTable, Tabs } from "@/components/ui";
import { FieldsForm, defaultValues, type FieldDef, type Values } from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { cn } from "@/lib/cn";
import { CodeEditor } from "../../_shared/developer-p0w2-1/code-ui";
import { useLiveRun } from "../../_shared/developer-p0w2-1/use-live-run";
import { collapseRows, compareJson, diffExport, type Cell, type CompareResult, type DiffFormat, type Row } from "./logic";

const options: FieldDef[] = [
  { type: "toggle", key: "ignoreFormatting", label: "Ignore formatting", default: true, hint: "Whitespace, indentation and number style do not count." },
  { type: "toggle", key: "ignoreKeyOrder", label: "Ignore key order", default: false, hint: "Objects with the same keys in a different order match." },
  { type: "toggle", key: "ignoreArrayOrder", label: "Ignore array order", default: false, hint: "Arrays with the same items in a different order match." },
  { type: "toggle", key: "collapse", label: "Hide unchanged lines", default: true, hint: "Shows 3 lines of context around each change." },
];
const DEFAULTS = defaultValues(options);

const LEFT = `{
  "name": "Ada Lovelace",
  "roles": ["admin"],
  "address": { "city": "London", "zip": "N1" },
  "active": true
}`;
const RIGHT = `{
  "name": "Ada Lovelace",
  "roles": ["admin", "editor"],
  "address": { "city": "Paris", "zip": "N1" },
  "active": false,
  "email": "ada@example.com"
}`;

const SEP = "\u0000";
const MAX_ROWS = 4000;

const run = (joined: string, o: Record<string, unknown>): CompareResult => {
  const at = joined.indexOf(SEP);
  return compareJson(joined.slice(0, at), joined.slice(at + 1), {
    ignoreFormatting: Boolean(o.ignoreFormatting),
    ignoreKeyOrder: Boolean(o.ignoreKeyOrder),
    ignoreArrayOrder: Boolean(o.ignoreArrayOrder),
  });
};
const onError = (message: string): CompareResult => ({
  error: { side: "left", message, line: 1, column: 1, snippet: "" },
  identical: false,
  onlyFormatting: false,
  changes: [],
  counts: { added: 0, removed: 0, changed: 0, reordered: 0 },
  rows: [],
  leftText: "",
  rightText: "",
});

function Text({ cell, tone }: { cell: Cell; tone: "red" | "green" | "none" }) {
  const hl = tone === "red" ? "rounded-sm bg-red-300/70 dark:bg-red-700/60" : "rounded-sm bg-emerald-300/70 dark:bg-emerald-700/60";
  if (!cell.parts) return <>{cell.text || " "}</>;
  return (
    <>
      {cell.parts.map((p, i) => (
        <span key={i} className={p.changed ? hl : undefined}>
          {p.text}
        </span>
      ))}
    </>
  );
}

function SideCell({ cell, tone, mark }: { cell?: Cell; tone: "red" | "green" | "none"; mark: string }) {
  return (
    <div
      className={cn(
        "flex min-w-0 font-mono text-[13px] leading-5",
        !cell && "bg-zinc-100/70 dark:bg-zinc-900/60",
        cell && tone === "red" && "bg-red-50 dark:bg-red-950/40",
        cell && tone === "green" && "bg-emerald-50 dark:bg-emerald-950/40",
      )}
    >
      <span className="w-10 shrink-0 select-none pr-2 text-right text-[11px] leading-5 tabular-nums text-zinc-400">{cell?.no ?? ""}</span>
      <span aria-hidden className="w-4 shrink-0 select-none text-center text-zinc-400">{cell ? mark : ""}</span>
      <span className="min-w-0 whitespace-pre-wrap break-all pr-2">{cell ? <Text cell={cell} tone={tone} /> : null}</span>
    </div>
  );
}

function SkipRow({ count }: { count: number }) {
  return <div className="bg-zinc-50 py-0.5 text-center text-[11px] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">… {count} unchanged {count === 1 ? "line" : "lines"} …</div>;
}

function SideBySide({ rows }: { rows: Row[] }) {
  return (
    <div className="divide-y divide-zinc-100 dark:divide-zinc-900">
      {rows.map((r, i) =>
        r.kind === "skip" ? (
          <SkipRow key={i} count={r.count} />
        ) : (
          <div key={i} className="grid grid-cols-2 divide-x divide-zinc-200 dark:divide-zinc-800">
            <SideCell cell={r.kind === "add" ? undefined : r.left} tone={r.kind === "equal" ? "none" : "red"} mark={r.kind === "equal" ? "" : "-"} />
            <SideCell cell={r.kind === "remove" ? undefined : r.right} tone={r.kind === "equal" ? "none" : "green"} mark={r.kind === "equal" ? "" : "+"} />
          </div>
        ),
      )}
    </div>
  );
}

function Inline({ rows }: { rows: Row[] }) {
  const out: React.ReactNode[] = [];
  rows.forEach((r, i) => {
    if (r.kind === "skip") out.push(<SkipRow key={i} count={r.count} />);
    else if (r.kind === "equal") out.push(<InlineLine key={i} no={r.left.no} cell={r.left} tone="none" mark=" " />);
    else if (r.kind === "remove") out.push(<InlineLine key={i} no={r.left.no} cell={r.left} tone="red" mark="-" />);
    else if (r.kind === "add") out.push(<InlineLine key={i} no={r.right.no} cell={r.right} tone="green" mark="+" />);
    else {
      out.push(<InlineLine key={`${i}l`} no={r.left.no} cell={r.left} tone="red" mark="-" />);
      out.push(<InlineLine key={`${i}r`} no={r.right.no} cell={r.right} tone="green" mark="+" />);
    }
  });
  return <div>{out}</div>;
}

function InlineLine({ no, cell, tone, mark }: { no: number; cell: Cell; tone: "red" | "green" | "none"; mark: string }) {
  return (
    <div className={cn("flex font-mono text-[13px] leading-5", tone === "red" && "bg-red-50 dark:bg-red-950/40", tone === "green" && "bg-emerald-50 dark:bg-emerald-950/40")}>
      <span className="w-10 shrink-0 select-none pr-2 text-right text-[11px] leading-5 tabular-nums text-zinc-400">{no}</span>
      <span aria-hidden className="w-4 shrink-0 select-none text-center text-zinc-400">{mark}</span>
      <span className="min-w-0 whitespace-pre-wrap break-all pr-2">
        <Text cell={cell} tone={tone} />
      </span>
    </div>
  );
}

const show = (v: unknown): string => {
  const s = JSON.stringify(v);
  const t = s === undefined ? "" : s;
  return t.length > 140 ? `${t.slice(0, 137)}…` : t;
};

const TONE = { added: "green", removed: "red", changed: "amber", reordered: "violet" } as const;

export default function JsonCompare() {
  const [saved, setSaved] = useLocalStorageState<Values>("dev:json-compare:opts", DEFAULTS);
  const opts = { ...DEFAULTS, ...saved };
  const optsKey = JSON.stringify({ ignoreFormatting: opts.ignoreFormatting, ignoreKeyOrder: opts.ignoreKeyOrder, ignoreArrayOrder: opts.ignoreArrayOrder });
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const [view, setView] = useState<"side" | "inline" | "changes">("side");
  const [format, setFormat] = useState<DiffFormat>("unified");
  const [note, setNote] = useState<string | null>(null);

  const joined = left.trim() && right.trim() ? `${left}${SEP}${right}` : "";
  const { shown, fresh, pending } = useLiveRun<CompareResult>(joined, optsKey, run, onError);
  const result = shown;
  const errorLeft = fresh?.error?.side === "left" && fresh.error.line ? fresh.error.line : null;
  const errorRight = fresh?.error?.side === "right" && fresh.error.line ? fresh.error.line : null;

  const rows = result && !result.error ? (opts.collapse ? collapseRows(result.rows, 3) : result.rows) : [];
  const shownRows = rows.slice(0, MAX_ROWS);
  const exp = result && !result.error ? diffExport(result, format) : null;
  const c = result?.counts;

  const loader = (set: (s: string) => void) => (text: string) => {
    setNote(null);
    set(text);
  };
  const upload = async (file: File | undefined, set: (s: string) => void) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) return setNote("That file is larger than 20 MB. Paste a smaller part instead.");
    loader(set)(await file.text());
  };
  const paste = async (set: (s: string) => void) => {
    try {
      loader(set)(await navigator.clipboard.readText());
    } catch {
      setNote("Your browser did not allow reading the clipboard. Press Ctrl+V (or Cmd+V) in the box instead.");
    }
  };

  const side = (label: string, value: string, set: (s: string) => void, errorLine: number | null) => (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{label}</span>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="ghost" icon={<ClipboardPaste />} onClick={() => paste(set)}>
            Paste
          </Button>
          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-xs font-medium text-zinc-700 focus-within:ring-2 focus-within:ring-blue-500/50 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70">
            <FileUp className="size-3.5" />
            Upload
            <input
              type="file"
              accept=".json,.txt,application/json,text/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                void upload(f, set);
              }}
            />
          </label>
          <Button size="sm" variant="ghost" icon={<Eraser />} disabled={!value} onClick={() => loader(set)("")}>
            Clear
          </Button>
        </div>
      </div>
      <CodeEditor label={label} value={value} onChange={loader(set)} errorLine={errorLine} placeholder="Paste JSON or drop a file here…" height={300} onDropFile={loader(set)} onDropError={setNote} />
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <FieldsForm fields={options} values={opts} onChange={(k, v) => setSaved((p) => ({ ...DEFAULTS, ...p, [k]: v }))} />
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" icon={<Sparkles />} onClick={() => { setNote(null); setLeft(LEFT); setRight(RIGHT); }}>
          Load example
        </Button>
        <Button size="sm" variant="outline" icon={<ArrowLeftRight />} disabled={!left && !right} onClick={() => { setLeft(right); setRight(left); }}>
          Swap sides
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {side("Original JSON", left, setLeft, errorLeft)}
        {side("Changed JSON", right, setRight, errorRight)}
      </div>
      {note && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{note}</p>}

      {!result ? (
        <Card className="text-sm text-zinc-600 dark:text-zinc-400">Paste JSON into both boxes (or press Load example). The differences appear here as you type.</Card>
      ) : result.error ? (
        <Alert tone="error" title={`The ${result.error.side === "left" ? "original" : "changed"} JSON is invalid at line ${result.error.line}, column ${result.error.column}`}>
          {result.error.message}
          {result.error.hint && <span className="mt-1 block text-xs">{result.error.hint}</span>}
          {result.error.snippet && <pre className="mt-2 overflow-x-auto rounded-md bg-white/60 p-2 font-mono text-xs dark:bg-black/30">{result.error.snippet}</pre>}
        </Alert>
      ) : (
        <div className="flex flex-col gap-3" aria-busy={pending}>
          {result.identical ? (
            <Alert tone="success">The two documents are identical{opts.ignoreFormatting ? " once formatting is ignored" : ""}.</Alert>
          ) : result.onlyFormatting ? (
            <Alert tone="info">The values are the same. The text differs only in whitespace, key order or number style, so there are no data changes.</Alert>
          ) : (
            <div role="status" className="flex flex-wrap items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
              <span className="font-medium">{result.changes.length} {result.changes.length === 1 ? "difference" : "differences"}:</span>
              <Badge tone="green">{c?.added} added</Badge>
              <Badge tone="red">{c?.removed} removed</Badge>
              <Badge tone="amber">{c?.changed} changed</Badge>
              {c && c.reordered > 0 && <Badge tone="violet">{c.reordered} reordered</Badge>}
              {pending && <span className="text-xs text-zinc-500">Updating…</span>}
            </div>
          )}

          <Tabs
            value={view}
            onChange={setView}
            items={[
              { value: "side", label: "Side by side" },
              { value: "inline", label: "Inline" },
              { value: "changes", label: `Changes (${result.changes.length})` },
            ]}
          />
          {view === "changes" ? (
            <SimpleTable
              headers={["Change", "Path", "Original", "Changed"]}
              maxHeight={460}
              emptyText="No data differences."
              rows={result.changes.slice(0, 1000).map((ch) => [
                <Badge key="t" tone={TONE[ch.type]}>{ch.type}</Badge>,
                <code key="p" className="break-all text-xs">{ch.path}</code>,
                <code key="l" className="break-all text-xs">{ch.type === "reordered" ? (ch.left as string[]).join(", ") : show(ch.left)}</code>,
                <code key="r" className="break-all text-xs">{ch.type === "reordered" ? (ch.right as string[]).join(", ") : show(ch.right)}</code>,
              ])}
              align={["left", "left", "left", "left"]}
            />
          ) : (
            <div className="max-h-[560px] overflow-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
              <div className={view === "side" ? "min-w-[560px]" : undefined}>
                {shownRows.length === 0 ? <p className="p-3 text-sm text-zinc-500">No line differences.</p> : view === "side" ? <SideBySide rows={shownRows} /> : <Inline rows={shownRows} />}
              </div>
            </div>
          )}
          {rows.length > MAX_ROWS && <p className="text-xs text-zinc-500">Showing the first {MAX_ROWS.toLocaleString("en-US")} of {rows.length.toLocaleString("en-US")} rows. Download the diff to see everything.</p>}
          {result.changes.length > 1000 && view === "changes" && <p className="text-xs text-zinc-500">Showing the first 1,000 changes. Download the change list to see all {result.changes.length.toLocaleString("en-US")}.</p>}

          {exp && (
            <Card>
              <div className="flex flex-wrap items-center gap-3">
                <Segmented
                  aria-label="Diff format"
                  size="sm"
                  value={format}
                  onChange={setFormat}
                  options={[
                    { value: "unified", label: "Unified diff" },
                    { value: "list-text", label: "Change list (text)" },
                    { value: "list-json", label: "Change list (JSON)" },
                  ]}
                />
                <CopyButton text={exp.text} label="Copy diff" />
                <DownloadButton filename={exp.filename} text={exp.text} mime={exp.mime} label="Download diff" />
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
