"use client";

import { useState } from "react";
import { FileUp, Printer, Trash2 } from "lucide-react";
import { Alert, Button, Card, DownloadButton } from "@/components/ui";
import { escapeHtml, printHtml } from "@/lib/doc-export";
import { formatBytes } from "@/lib/format";
import { zipFiles } from "@/lib/zip";
import { MODULES, STATUS_OPTIONS, exportFilename, parseWorkspaceJson, registerCsv, type WorkspaceState } from "./logic";

interface BackupPanelProps {
  state: WorkspaceState;
  onReplace: (next: WorkspaceState) => void;
  onMerge: (incoming: WorkspaceState) => void;
  onClear: () => void;
}

interface Pending {
  state: WorkspaceState;
  docCount: number;
  fileName: string;
}

export function BackupPanel({ state, onReplace, onMerge, onClear }: BackupPanelProps) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const size = formatBytes(JSON.stringify(state).length);
  const empty = state.docs.length === 0;

  const readFile = async (file: File) => {
    setNotice(null);
    const result = parseWorkspaceJson(await file.text());
    if (result.ok) {
      setError(null);
      setPending({ state: result.state, docCount: result.docCount, fileName: file.name });
    } else {
      setPending(null);
      setError(result.error);
    }
  };

  const printRegister = () => {
    const head = ["Module", "Title", "Status", "Party or owner", "Review date"].map((h) => `<th>${h}</th>`).join("");
    const rows = state.docs
      .map((d) => {
        const mod = MODULES.find((m) => m.key === d.module)?.label ?? d.module;
        const status = STATUS_OPTIONS.find((s) => s.value === d.status)?.label ?? d.status;
        return `<tr>${[mod, d.title, status, d.party, d.reviewDate].map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`;
      })
      .join("");
    printHtml("Legal document register", `<h1>Legal document register</h1><table><tr>${head}</tr>${rows}</table>`);
  };

  return (
    <div className="flex flex-col gap-5">
      <Alert tone="info" title="Your workspace lives in this browser">
        Documents, checklist ticks and your profile are saved automatically in this browser on this device. Nothing is uploaded, there is no account, and once the page has loaded you can keep working without an internet connection. PDF export loads its engine the first time you use it, so click it once while you are online. Data is not shared between devices, so use the backup below to move it.
      </Alert>

      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Export</h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {state.docs.length} {state.docs.length === 1 ? "document" : "documents"}, about {size} stored. Browsers usually allow around 5 MB per site, so export a backup from time to time.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <DownloadButton size="md" label="Backup (JSON)" filename="legal-workspace-backup.json" mime="application/json;charset=utf-8" text={() => JSON.stringify(state, null, 2)} />
          <DownloadButton size="md" label="Document register (CSV)" filename="legal-document-register.csv" mime="text/csv;charset=utf-8" text={() => registerCsv(state.docs)} disabled={empty} />
          <DownloadButton
            size="md"
            label="All documents (ZIP of Markdown)"
            filename="legal-documents.zip"
            disabled={empty}
            getBlob={() =>
              zipFiles([
                ...state.docs.map((d) => ({ name: `${d.module}/${exportFilename(d)}.md`, data: d.body })),
                { name: "document-register.csv", data: registerCsv(state.docs) },
              ])
            }
          />
          <Button variant="outline" icon={<Printer />} onClick={printRegister} disabled={empty}>
            Print register
          </Button>
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Import a backup</h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">Choose a backup file that was exported from this workspace. You can merge it into what you have or replace everything.</p>
        </div>
        <div>
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-zinc-200 px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900">
            <FileUp className="size-4" /> Choose backup file
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void readFile(f);
              }}
            />
          </label>
        </div>
        {error && <Alert tone="error">{error}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
        {pending && (
          <Alert tone="info" title={`${pending.fileName}: ${pending.docCount} ${pending.docCount === 1 ? "document" : "documents"}`}>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => {
                  onMerge(pending.state);
                  setNotice(`Merged ${pending.docCount} ${pending.docCount === 1 ? "document" : "documents"} into your workspace.`);
                  setPending(null);
                }}
              >
                Merge into my workspace
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (window.confirm("Replace everything in this workspace with the backup? This cannot be undone.")) {
                    onReplace(pending.state);
                    setNotice("Your workspace was replaced with the backup.");
                    setPending(null);
                  }
                }}
              >
                Replace my workspace
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPending(null)}>
                Cancel
              </Button>
            </div>
          </Alert>
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Clear this workspace</h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">Deletes every document, checklist tick and profile detail stored in this browser. Export a backup first if you may want them again.</p>
        </div>
        <div>
          <Button
            variant="danger"
            icon={<Trash2 />}
            onClick={() => {
              if (window.confirm("Delete everything in this workspace? This cannot be undone.")) {
                onClear();
                setNotice("The workspace was cleared.");
                setPending(null);
              }
            }}
          >
            Clear workspace
          </Button>
        </div>
      </Card>
    </div>
  );
}
