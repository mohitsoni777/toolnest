"use client";

import { useState } from "react";
import { Alert, Badge, Card } from "@/components/ui";
import { TableTool, todayISO, type CalcOutput, type ChartSpec, type ColumnDef, type Row } from "@/components/tool-kit";
import { useAfterMount } from "@/hooks/useClient";
import { ATTENTION_DAYS, CATEGORIES, STARTER_ROWS, STATUSES, categoryCounts, expiryInfo, needsAttention, statusCounts, summarize, tagCounts } from "./logic";

export default function LegalDocumentOrganizer() {
  // Today's date is only known in the browser, so it is filled in after the first render.
  const [today, setToday] = useState("");
  useAfterMount(() => setToday(todayISO()));

  const columns: ColumnDef[] = [
    { key: "name", label: "Document", type: "text", width: "15rem", placeholder: "e.g. Office lease" },
    { key: "category", label: "Category", type: "select", options: [...CATEGORIES], width: "10rem" },
    { key: "party", label: "Party", type: "text", width: "10rem", placeholder: "Who it is with" },
    { key: "tags", label: "Tags", type: "text", width: "10rem", placeholder: "comma, separated" },
    { key: "status", label: "Status", type: "select", options: [...STATUSES], width: "8rem" },
    { key: "signed", label: "Signed or effective", type: "date", width: "9rem" },
    { key: "expires", label: "Renewal or expiry", type: "date", width: "9rem" },
    { key: "daysLeft", label: "Days left", type: "computed", computedFormat: "text", width: "8rem", compute: (row) => expiryInfo(row.expires, today).label },
    { key: "location", label: "Where kept", type: "text", width: "10rem", placeholder: "Folder, shelf or link" },
    { key: "notes", label: "Notes", type: "text", width: "14rem" },
  ];

  const summary = (rows: Row[]): CalcOutput[] => {
    const s = summarize(rows, today);
    return [
      { label: "Documents", value: s.total, format: "integer", highlight: true },
      { label: "Signed or active", value: s.inForce, format: "integer" },
      { label: "Still to collect or finish", value: s.open, format: "integer", hint: "To collect, draft or in review" },
      today ? { label: `Renewals due in ${ATTENTION_DAYS} days or overdue`, value: s.attention, format: "integer" } : { label: `Renewals due in ${ATTENTION_DAYS} days or overdue`, value: "Checking dates", format: "text" },
    ];
  };

  const charts = (rows: Row[]): ChartSpec[] => {
    const specs: ChartSpec[] = [];
    const cats = categoryCounts(rows).filter((c) => c.count > 0);
    const states = statusCounts(rows).filter((c) => c.count > 0);
    if (cats.length > 0) specs.push({ type: "bar", title: "Documents by category", data: cats.map((c) => ({ label: c.name, value: c.count })) });
    if (states.length > 0) specs.push({ type: "donut", title: "Documents by status", data: states.map((c) => ({ label: c.name, value: c.count })), centerLabel: "Documents", centerValue: String(rows.length) });
    return specs;
  };

  const extra = (rows: Row[]) => {
    const attention = needsAttention(rows, today);
    const tags = tagCounts(rows);
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <h3 className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Needs attention</h3>
          {!today ? (
            <p className="text-sm text-zinc-500">Checking today&apos;s date…</p>
          ) : attention.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Nothing is overdue or due in the next {ATTENTION_DAYS} days. Add renewal or expiry dates to your documents to see reminders here.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {attention.map((a, i) => (
                <li key={`${a.name}-${i}`} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-zinc-800 dark:text-zinc-200">{a.name}</span>
                  <Badge tone={a.info.level === "overdue" ? "red" : "amber"}>{a.info.label}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h3 className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Tags</h3>
          {tags.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Add comma-separated tags such as contract, renewal or hr to group documents across categories.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <Badge key={t.name} tone="blue">
                  {t.name} · {t.count}
                </Badge>
              ))}
            </div>
          )}
        </Card>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <Alert tone="info">
        This register tracks which legal documents you have, who they are with, where the originals are kept and when they need renewing. It does not store the files themselves, so keep the originals in a safe place. The starter rows are common documents to collect; edit or delete them and add your own.
      </Alert>
      <TableTool
        columns={columns}
        initialRows={STARTER_ROWS}
        storageKey="legal-document-organizer"
        exportName="legal-document-register"
        addLabel="Add document"
        emptyText="No documents yet. Add one to start your register."
        summary={summary}
        charts={charts}
        renderExtra={extra}
      />
    </div>
  );
}
