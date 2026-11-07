"use client";

import { useId, useState } from "react";
import { Copy as CopyIcon, FileDown, Printer, Trash2 } from "lucide-react";
import { Badge, Button, Card, CopyButton, DownloadButton, Field, Input, Segmented, Select, Textarea } from "@/components/ui";
import { blocksToHtml, blocksToText } from "@/lib/doc-blocks";
import { downloadWord, printHtml } from "@/lib/doc-export";
import { blocksToPdf } from "@/lib/pdf";
import { DocPreview } from "./doc-preview";
import { STATUS_OPTIONS, applyBlanks, dueState, exportFilename, extractBlanks, markdownToBlocks, type DocStatus, type WorkspaceDoc } from "./logic";

interface DocEditorProps {
  doc: WorkspaceDoc;
  partyLabel: string;
  today: string;
  onChange: (patch: Partial<WorkspaceDoc>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function DocEditor({ doc, partyLabel, today, onChange, onDuplicate, onDelete }: DocEditorProps) {
  const uid = useId();
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [fills, setFills] = useState<Record<string, string>>({});
  const blanks = extractBlanks(doc.body);
  const blocks = markdownToBlocks(doc.body);
  const due = dueState(doc.reviewDate, today);
  const name = exportFilename(doc);
  const asText = () => blocksToText(blocks);
  const asHtml = () => blocksToHtml(blocks);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor={`${uid}-title`} className="sm:col-span-2">
            <Input id={`${uid}-title`} value={doc.title} onChange={(e) => onChange({ title: e.target.value })} />
          </Field>
          <Field label="Status" htmlFor={`${uid}-status`}>
            <Select id={`${uid}-status`} value={doc.status} onChange={(v: DocStatus) => onChange({ status: v })} options={STATUS_OPTIONS} />
          </Field>
          <Field label={partyLabel} htmlFor={`${uid}-party`}>
            <Input id={`${uid}-party`} value={doc.party} onChange={(e) => onChange({ party: e.target.value })} placeholder={partyLabel === "Owner" ? "Team or person responsible" : "Who it is with"} />
          </Field>
          <Field label="Effective date" htmlFor={`${uid}-effective`}>
            <Input id={`${uid}-effective`} type="date" value={doc.effectiveDate} onChange={(e) => onChange({ effectiveDate: e.target.value })} />
          </Field>
          <Field
            label="Review, renewal or expiry date"
            htmlFor={`${uid}-review`}
            aside={due.level === "overdue" ? <Badge tone="red">{due.label}</Badge> : due.level === "soon" ? <Badge tone="amber">{due.label}</Badge> : due.level === "ok" ? <Badge tone="neutral">{due.label}</Badge> : undefined}
          >
            <Input id={`${uid}-review`} type="date" value={doc.reviewDate} onChange={(e) => onChange({ reviewDate: e.target.value })} />
          </Field>
          <Field label="Tags" htmlFor={`${uid}-tags`} hint="Comma-separated, for example client, renewal.">
            <Input id={`${uid}-tags`} value={doc.tags} onChange={(e) => onChange({ tags: e.target.value })} />
          </Field>
          <Field label="Notes" htmlFor={`${uid}-notes`}>
            <Textarea id={`${uid}-notes`} rows={2} value={doc.notes} onChange={(e) => onChange({ notes: e.target.value })} placeholder="Key dates, who has the original, open questions" />
          </Field>
        </div>
      </Card>

      {blanks.length > 0 && (
        <Card className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Fill in the blanks ({blanks.length} left)</h3>
            <Button
              size="sm"
              disabled={!Object.values(fills).some((v) => v.trim())}
              onClick={() => {
                onChange({ body: applyBlanks(doc.body, fills) });
                setFills({});
              }}
            >
              Fill in
            </Button>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">These details are still in [square brackets] in the text. Type values for any of them and click Fill in. Every matching blank is replaced, and the rest stay as they are.</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {blanks.slice(0, 40).map((label, i) => (
              <Field key={label} label={label} htmlFor={`${uid}-blank-${i}`}>
                <Input id={`${uid}-blank-${i}`} value={fills[label] ?? ""} onChange={(e) => setFills((f) => ({ ...f, [label]: e.target.value }))} />
              </Field>
            ))}
          </div>
          {blanks.length > 40 && <p className="text-xs text-zinc-500">Showing the first 40 blanks. Fill them in, and the next ones appear.</p>}
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          aria-label="Edit or preview"
          size="sm"
          value={view}
          onChange={setView}
          options={[
            { value: "edit", label: "Edit text" },
            { value: "preview", label: "Preview" },
          ]}
        />
        <div className="flex flex-wrap gap-1.5">
          <CopyButton text={asText} />
          <DownloadButton label=".txt" filename={`${name}.txt`} text={asText} />
          <DownloadButton label=".md" filename={`${name}.md`} mime="text/markdown;charset=utf-8" text={() => doc.body} />
          <Button size="sm" variant="outline" icon={<FileDown />} onClick={() => downloadWord(doc.title, asHtml(), `${name}.doc`)}>
            Word
          </Button>
          <DownloadButton
            label="PDF"
            filename={`${name}.pdf`}
            getBlob={async () => {
              const bytes = await blocksToPdf(blocks, { title: doc.title });
              const copy = new Uint8Array(bytes.byteLength);
              copy.set(bytes);
              return new Blob([copy.buffer], { type: "application/pdf" });
            }}
          />
          <Button size="sm" variant="outline" icon={<Printer />} onClick={() => printHtml(doc.title, asHtml())}>
            Print
          </Button>
        </div>
      </div>

      {view === "edit" ? (
        <div className="flex flex-col gap-2">
          <Textarea aria-label="Document text" rows={24} spellCheck value={doc.body} onChange={(e) => onChange({ body: e.target.value })} className="leading-relaxed" />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Formatting: <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">#</code> title, <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">##</code> heading, <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">-</code> bullet,{" "}
            <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">**Label:** value</code> for a labeled line, <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">&gt;</code> for small print. A blank line starts a new paragraph, and two blank lines leave extra space.
          </p>
        </div>
      ) : (
        <DocPreview blocks={blocks} />
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" icon={<CopyIcon />} onClick={onDuplicate}>
          Duplicate
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<Trash2 />}
          onClick={() => {
            if (window.confirm("Delete this document? This cannot be undone.")) onDelete();
          }}
        >
          Delete
        </Button>
      </div>
    </div>
  );
}
