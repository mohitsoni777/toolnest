"use client";

import { useState } from "react";
import { TextTool, bool, str, type FieldDef, type Values } from "@/components/tool-kit";
import { Badge, SimpleTable, Tabs } from "@/components/ui";
import { ReportActions } from "../../_shared/text-p0w2-1/analysis-ui";
import { cn } from "@/lib/cn";
import { duplicatesCsv, removeDuplicateLines, type DedupeOptions } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "keep",
    label: "Keep",
    default: "first",
    options: [
      { value: "first", label: "First copy" },
      { value: "last", label: "Last copy" },
    ],
  },
  {
    type: "select",
    key: "spaces",
    label: "Spaces",
    default: "trim",
    options: [
      { value: "trim", label: "Ignore spaces at start and end" },
      { value: "all", label: "Ignore all spaces" },
      { value: "exact", label: "Compare exactly" },
    ],
  },
  { type: "toggle", key: "ignoreCase", label: "Ignore case", hint: "“Apple” and “apple” count as the same line.", default: false },
  { type: "toggle", key: "removeBlank", label: "Remove blank lines", default: false },
];

function dedupeOptions(o: Values): DedupeOptions {
  return {
    keep: str(o, "keep", "first") === "last" ? "last" : "first",
    ignoreCase: bool(o, "ignoreCase"),
    spaces: str(o, "spaces", "trim") as DedupeOptions["spaces"],
    removeBlank: bool(o, "removeBlank"),
  };
}

function transform(input: string, o: Values) {
  const r = removeDuplicateLines(input, dedupeOptions(o));
  return {
    output: r.text,
    stats: [
      { label: "Lines in", value: r.before },
      { label: "Lines out", value: r.after },
      { label: "Removed", value: r.removed },
      { label: "Repeated lines", value: r.groups.length },
    ],
  };
}

const LIMIT = 500;

function Panel({ text, o }: { text: string; o: Values }) {
  const [tab, setTab] = useState<"dups" | "lines">("dups");
  const r = removeDuplicateLines(text, dedupeOptions(o));
  if (!text) return null;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: "dups", label: `Duplicates found (${r.groups.length})` },
            { value: "lines", label: "Line by line" },
          ]}
        />
        <ReportActions report={r.groups.map((g) => `${g.count} x ${g.text}`).join("\n")} filename="duplicates-report.txt" csv={duplicatesCsv(r)} csvFilename="duplicates.csv" disabled={r.groups.length === 0} />
      </div>
      {tab === "dups" ? (
        <SimpleTable
          headers={["Line", "Times found", "First seen on line"]}
          align={["left", "right", "right"]}
          maxHeight={360}
          rows={r.groups.slice(0, 1000).map((g) => [<span key={g.firstLine} className="whitespace-pre-wrap break-words font-mono text-[13px]">{g.text}</span>, g.count, g.firstLine])}
          emptyText="No duplicate lines found."
        />
      ) : (
        <div className="max-h-[360px] overflow-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <ol className="divide-y divide-zinc-100 text-[13px] dark:divide-zinc-800">
            {r.lines.slice(0, LIMIT).map((l, i) => (
              <li
                key={i}
                className={cn(
                  "flex items-start gap-3 px-3 py-1.5",
                  l.status === "duplicate" && "bg-red-50 dark:bg-red-950/30",
                  l.status === "kept" && l.repeated && "bg-amber-50 dark:bg-amber-950/30",
                )}
              >
                <span className="w-8 shrink-0 text-right tabular-nums text-zinc-400">{i + 1}</span>
                <span className={cn("min-w-0 flex-1 whitespace-pre-wrap break-words font-mono", l.status === "duplicate" && "text-zinc-500 line-through dark:text-zinc-400")}>{l.line || " "}</span>
                {l.status === "duplicate" && <Badge tone="red">{l.of ? `repeat of ${l.of}` : "removed"}</Badge>}
                {l.status === "kept" && l.repeated && <Badge tone="amber">kept</Badge>}
              </li>
            ))}
          </ol>
          {r.lines.length > LIMIT && <p className="border-t border-zinc-200 px-3 py-2 text-xs text-zinc-500 dark:border-zinc-800">Showing the first {LIMIT} of {r.lines.length} lines. The cleaned text covers all of them.</p>}
        </div>
      )}
    </div>
  );
}

export default function RemoveDuplicateLines() {
  return (
    <TextTool
      transform={transform}
      options={options}
      storageKey="remove-duplicate-lines"
      sample={"apple\nbanana\nApple\napple \ncherry\nbanana\n\ndate\ncherry"}
      mono
      outputFilename="unique-lines.txt"
      renderExtra={(input, o) => <Panel text={input} o={o} />}
    />
  );
}
