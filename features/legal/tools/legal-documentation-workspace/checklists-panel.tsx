"use client";

import { useState } from "react";
import { Plus, Printer, RotateCcw, X } from "lucide-react";
import { Button, Card, CopyButton, Input, Progress, Select } from "@/components/ui";
import { escapeHtml, printHtml } from "@/lib/doc-export";
import { cn } from "@/lib/cn";
import { CUSTOM_GROUP, checkKey, listProgress, type WorkspaceChecklist } from "./checklists";

interface ChecklistsPanelProps {
  lists: WorkspaceChecklist[];
  checks: Record<string, boolean>;
  customItems: Record<string, string[]>;
  onToggle: (key: string, done: boolean) => void;
  onAddCustom: (listId: string, text: string) => void;
  onRemoveCustom: (listId: string, text: string) => void;
  onReset: (listId: string) => void;
}

export function ChecklistsPanel({ lists, checks, customItems, onToggle, onAddCustom, onRemoveCustom, onReset }: ChecklistsPanelProps) {
  const [activeId, setActiveId] = useState(lists[0]?.id ?? "");
  const [draft, setDraft] = useState("");
  const active = lists.find((l) => l.id === activeId) ?? lists[0];
  if (!active) return null;
  const custom = customItems[active.id] ?? [];
  const progress = listProgress(active, checks, custom);
  const groups = custom.length > 0 ? [...active.groups, { title: CUSTOM_GROUP, items: custom }] : active.groups;
  const mark = (group: string, item: string) => (checks[checkKey(active.id, group, item)] ? "[x]" : "[ ]");
  const asText = () => [active.title, ...groups.map((g) => `\n${g.title}\n${g.items.map((it) => `${mark(g.title, it)} ${it}`).join("\n")}`)].join("\n");
  const print = () =>
    printHtml(
      active.title,
      `<h1>${escapeHtml(active.title)}</h1>${groups.map((g) => `<h2>${escapeHtml(g.title)}</h2><ul>${g.items.map((it) => `<li>${checks[checkKey(active.id, g.title, it)] ? "&#9745;" : "&#9744;"} ${escapeHtml(it)}</li>`).join("")}</ul>`).join("")}`,
    );

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,18rem)_1fr] sm:items-end">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="workspace-checklist" className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Checklist
            </label>
            <Select id="workspace-checklist" value={active.id} onChange={setActiveId} options={lists.map((l) => ({ value: l.id, label: l.title }))} />
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{active.description}</p>
        </div>
        <Progress value={progress.total > 0 ? (progress.done / progress.total) * 100 : 0} label={`${progress.done} of ${progress.total} done`} />
        <div className="flex flex-wrap gap-2">
          <CopyButton text={asText} label="Copy list" />
          <Button size="sm" variant="outline" icon={<Printer />} onClick={print}>
            Print
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw />}
            onClick={() => {
              if (window.confirm("Untick every task in this checklist?")) onReset(active.id);
            }}
          >
            Untick all
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {groups.map((g) => {
          const isCustom = g.title === CUSTOM_GROUP;
          const done = g.items.filter((it) => checks[checkKey(active.id, g.title, it)]).length;
          return (
            <Card key={g.title}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{g.title}</h3>
                <span className="text-xs tabular-nums text-zinc-500">
                  {done}/{g.items.length}
                </span>
              </div>
              <ul className="flex flex-col gap-1">
                {g.items.map((it) => {
                  const key = checkKey(active.id, g.title, it);
                  const on = Boolean(checks[key]);
                  return (
                    <li key={key} className="flex items-start gap-1">
                      <label className="flex flex-1 cursor-pointer items-start gap-2 rounded-lg px-1.5 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                        <input type="checkbox" checked={on} onChange={(e) => onToggle(key, e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-zinc-900 dark:accent-white" />
                        <span className={cn("text-sm", on ? "text-zinc-400 line-through" : "text-zinc-800 dark:text-zinc-200")}>{it}</span>
                      </label>
                      {isCustom && <Button size="sm" variant="ghost" aria-label={`Remove ${it}`} icon={<X />} onClick={() => onRemoveCustom(active.id, it)} />}
                    </li>
                  );
                })}
              </ul>
            </Card>
          );
        })}
      </div>

      <Card>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const text = draft.trim();
            if (!text) return;
            onAddCustom(active.id, text);
            setDraft("");
          }}
        >
          <Input aria-label={`Add your own task to ${active.title}`} placeholder="Add your own task to this checklist" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <Button type="submit" variant="outline" icon={<Plus />} disabled={!draft.trim()}>
            Add
          </Button>
        </form>
      </Card>
    </div>
  );
}
