"use client";

import { useState } from "react";
import { FilePlus2, FileText, Plus } from "lucide-react";
import { Badge, Button, Card, EmptyState, Field, Input, Select } from "@/components/ui";
import { cn } from "@/lib/cn";
import { DocEditor } from "./doc-editor";
import { MODULES, STATUS_OPTIONS, dueState, filterDocs, type DocStatus, type ModuleKey, type WorkspaceDoc } from "./logic";
import { templatesFor } from "./templates";

interface ModulePanelProps {
  module: ModuleKey;
  docs: WorkspaceDoc[];
  today: string;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onCreate: (templateId: string | null) => void;
  onChange: (id: string, patch: Partial<WorkspaceDoc>) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

const STATUS_TONE: Record<DocStatus, "neutral" | "blue" | "green" | "amber" | "violet"> = {
  draft: "neutral",
  review: "amber",
  approved: "blue",
  signed: "green",
  archived: "violet",
};

export function ModulePanel({ module, docs, today, selectedId, onSelect, onCreate, onChange, onDuplicate, onDelete }: ModulePanelProps) {
  const mod = MODULES.find((m) => m.key === module) ?? MODULES[0];
  const templates = templatesFor(module);
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<DocStatus | "all">("all");
  const count = docs.filter((d) => d.module === module).length;
  const visible = filterDocs(docs, { module, query, status });
  const selected = docs.find((d) => d.id === selectedId && d.module === module) ?? null;
  const chosen = templates.find((t) => t.id === templateId);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <Card className="flex flex-col gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">New {mod.singular}</h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{mod.description}</p>
          </div>
          <Field label="Start from a template" htmlFor={`${module}-template`} hint={chosen?.description}>
            <Select id={`${module}-template`} value={templateId} onChange={setTemplateId} options={templates.map((t) => ({ value: t.id, label: t.name }))} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={<FilePlus2 />} disabled={!chosen} onClick={() => onCreate(templateId)}>
              Create from template
            </Button>
            <Button size="sm" variant="outline" icon={<Plus />} onClick={() => onCreate(null)}>
              Blank
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {mod.label} <span className="font-normal text-zinc-500">({count})</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <Input aria-label={`Search ${mod.label.toLowerCase()}`} placeholder="Search title, party, tags or notes" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Select aria-label="Filter by status" value={status} onChange={setStatus} options={[{ value: "all", label: "All statuses" }, ...STATUS_OPTIONS]} />
          </div>
          {visible.length === 0 ? (
            <p className="py-4 text-center text-sm text-zinc-500 dark:text-zinc-400">{count === 0 ? `No ${mod.label.toLowerCase()} yet. Create one from a template.` : "Nothing matches your search."}</p>
          ) : (
            <ul className="flex max-h-[28rem] flex-col gap-1.5 overflow-y-auto">
              {visible.map((d) => {
                const due = dueState(d.reviewDate, today);
                const active = d.id === selected?.id;
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(d.id)}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "flex w-full flex-col gap-1 rounded-[10px] border px-3 py-2 text-left transition-colors",
                        active ? "border-zinc-900 bg-zinc-50 dark:border-white dark:bg-zinc-800/60" : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/40",
                      )}
                    >
                      <span className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{d.title}</span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={STATUS_TONE[d.status]}>{STATUS_OPTIONS.find((s) => s.value === d.status)?.label}</Badge>
                        {d.party && <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">{d.party}</span>}
                        {due.level === "overdue" && <Badge tone="red">{due.label}</Badge>}
                        {due.level === "soon" && <Badge tone="amber">{due.label}</Badge>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="min-w-0">
        {selected ? (
          <DocEditor
            key={selected.id}
            doc={selected}
            partyLabel={mod.partyLabel}
            today={today}
            onChange={(patch) => onChange(selected.id, patch)}
            onDuplicate={() => onDuplicate(selected.id)}
            onDelete={() => onDelete(selected.id)}
          />
        ) : (
          <EmptyState
            icon={<FileText />}
            title={`Select or create a ${mod.singular}`}
            description="Pick a document from the list to edit it, or create one from a template. Templates use your company profile from the Overview tab."
          />
        )}
      </div>
    </div>
  );
}
