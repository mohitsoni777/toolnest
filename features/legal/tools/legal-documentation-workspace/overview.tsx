"use client";

import { useId } from "react";
import { FilePlus2 } from "lucide-react";
import { Badge, Button, Card, Field, Input, Progress, Select, Stat } from "@/components/ui";
import { ResultChart } from "@/components/tool-kit";
import { CURRENCY_OPTIONS } from "../../_shared/legal-p0-1/format";
import { JURISDICTION_OPTIONS } from "../../_shared/legal-p0-1/jurisdiction";
import type { ChecklistProgress } from "./checklists";
import { MODULES, STATUS_OPTIONS, workspaceStats, type ModuleKey, type Profile, type WorkspaceDoc } from "./logic";
import { templatesFor } from "./templates";

interface OverviewPanelProps {
  docs: WorkspaceDoc[];
  profile: Profile;
  today: string;
  checklist: ChecklistProgress;
  onProfile: (patch: Partial<Profile>) => void;
  onCreate: (module: ModuleKey, templateId: string) => void;
  onOpen: (module: ModuleKey, id: string) => void;
  onOpenChecklists: () => void;
}

const moduleLabel = (m: ModuleKey) => MODULES.find((x) => x.key === m)?.label ?? m;
const statusLabel = (v: string) => STATUS_OPTIONS.find((s) => s.value === v)?.label ?? v;

export function OverviewPanel({ docs, profile, today, checklist, onProfile, onCreate, onOpen, onOpenChecklists }: OverviewPanelProps) {
  const uid = useId();
  const s = workspaceStats(docs, today);
  const pct = checklist.total > 0 ? Math.round((checklist.done / checklist.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-5">
      {docs.length === 0 && (
        <Card className="flex flex-col gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Get started</h2>
            <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
              Fill in your company profile below, then create your first document from a template. Documents, ticks and settings are saved in this browser, so you can come back to them and work without an internet connection once the page has loaded.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {MODULES.map((m) => (
              <div key={m.key} className="flex flex-col gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{m.label}</p>
                {templatesFor(m.key)
                  .slice(0, 3)
                  .map((t) => (
                    <Button key={t.id} size="sm" variant="outline" icon={<FilePlus2 />} className="justify-start" onClick={() => onCreate(m.key, t.id)}>
                      {t.name}
                    </Button>
                  ))}
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Documents" value={s.total} highlight />
        <Stat label="In draft or review" value={s.inProgress} />
        <Stat label="Approved or signed" value={s.inForce} />
        <Stat label="Reviews due in 60 days" value={today ? s.attention.length : "…"} hint="Or overdue" />
        <Stat label="Checklist progress" value={`${pct}%`} hint={`${checklist.done} of ${checklist.total} tasks`} />
      </div>

      {docs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <ResultChart spec={{ type: "bar", title: "Documents by module", data: MODULES.map((m) => ({ label: m.label, value: s.byModule[m.key] })) }} />
          </Card>
          <Card>
            <ResultChart
              spec={{
                type: "donut",
                title: "Documents by status",
                data: STATUS_OPTIONS.filter((o) => s.byStatus[o.value] > 0).map((o) => ({ label: o.label, value: s.byStatus[o.value] })),
                centerLabel: "Documents",
                centerValue: String(s.total),
              }}
            />
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Needs attention</h2>
          {!today ? (
            <p className="text-sm text-zinc-500">Checking today&apos;s date…</p>
          ) : s.attention.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">No review, renewal or expiry dates are overdue or due in the next 60 days. Add dates to your documents to see reminders here.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {s.attention.slice(0, 8).map(({ doc, due }) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 text-sm">
                  <button type="button" onClick={() => onOpen(doc.module, doc.id)} className="min-w-0 truncate text-left text-zinc-800 underline-offset-2 hover:underline dark:text-zinc-200">
                    {doc.title}
                  </button>
                  <Badge tone={due.level === "overdue" ? "red" : "amber"}>{due.label}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Recently updated</h2>
          {s.recent.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Documents you create or edit appear here.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {s.recent.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 text-sm">
                  <button type="button" onClick={() => onOpen(doc.module, doc.id)} className="min-w-0 truncate text-left text-zinc-800 underline-offset-2 hover:underline dark:text-zinc-200">
                    {doc.title}
                  </button>
                  <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                    {moduleLabel(doc.module)} · {statusLabel(doc.status)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Checklists</h2>
          <Button size="sm" variant="outline" onClick={onOpenChecklists}>
            Open checklists
          </Button>
        </div>
        <Progress value={pct} label={`${checklist.done} of ${checklist.total} checklist tasks done`} />
      </Card>

      <Card className="flex flex-col gap-4">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Company profile</h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">Used to fill in templates when you create a document. Changing it does not alter documents you already created.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Company name" htmlFor={`${uid}-name`}>
            <Input id={`${uid}-name`} value={profile.companyName} placeholder="Acme Technologies Pvt Ltd" onChange={(e) => onProfile({ companyName: e.target.value })} />
          </Field>
          <Field label="Contact email" htmlFor={`${uid}-email`}>
            <Input id={`${uid}-email`} value={profile.contactEmail} placeholder="legal@example.com" onChange={(e) => onProfile({ contactEmail: e.target.value })} />
          </Field>
          <Field label="Address" htmlFor={`${uid}-address`} className="sm:col-span-2">
            <Input id={`${uid}-address`} value={profile.companyAddress} placeholder="Street, city, state, country" onChange={(e) => onProfile({ companyAddress: e.target.value })} />
          </Field>
          <Field label="Governing law" htmlFor={`${uid}-law`}>
            <Select id={`${uid}-law`} value={profile.jurisdiction} onChange={(v) => onProfile({ jurisdiction: v })} options={JURISDICTION_OPTIONS} />
          </Field>
          {profile.jurisdiction === "other" ? (
            <Field label="Governing law (other)" htmlFor={`${uid}-other`}>
              <Input id={`${uid}-other`} value={profile.customLaw} placeholder="e.g. Ireland" onChange={(e) => onProfile({ customLaw: e.target.value })} />
            </Field>
          ) : null}
          <Field label="City for courts or arbitration" htmlFor={`${uid}-venue`}>
            <Input id={`${uid}-venue`} value={profile.venue} placeholder="Mumbai" onChange={(e) => onProfile({ venue: e.target.value })} />
          </Field>
          <Field label="Currency" htmlFor={`${uid}-currency`}>
            <Select id={`${uid}-currency`} value={profile.currency} onChange={(v) => onProfile({ currency: v })} options={CURRENCY_OPTIONS.map((c) => ({ value: c.value, label: c.label }))} />
          </Field>
        </div>
      </Card>
    </div>
  );
}
