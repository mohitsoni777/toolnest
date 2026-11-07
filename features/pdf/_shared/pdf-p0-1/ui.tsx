"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, Eye, EyeOff, FileText, Lock, Redo2, RotateCcw, Undo2, X } from "lucide-react";
import { Alert, Badge, Button, Card, Dropzone, Input, Progress, Spinner } from "@/components/ui";
import { DownloadButton } from "@/components/ui/actions";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { cn } from "@/lib/cn";
import { formatBytes, formatPercent } from "@/lib/format";
import { zipFiles } from "@/lib/zip";
import { pagesLabel } from "./ranges";
import type { Job } from "./use-job";
import type { LoadedPdf, usePdfFile } from "./use-pdf-file";

export type PdfFileHandle = ReturnType<typeof usePdfFile>;

export const PDF_ACCEPT = ".pdf,application/pdf";
export const UNLOCK_PATH = "/pdf/unlock-pdf";

/** Drop area for one (or several) PDF files. */
export function PdfDrop({
  onFiles,
  multiple = false,
  label,
  hint,
  disabled,
  compact,
}: {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  label?: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
  compact?: boolean;
}) {
  return (
    <Dropzone
      accept={PDF_ACCEPT}
      multiple={multiple}
      maxSizeMB={200}
      onFiles={onFiles}
      label={label ?? (multiple ? "Drop PDF files here or click to choose" : "Drop a PDF here or click to choose")}
      hint={hint}
      disabled={disabled}
      compact={compact}
    />
  );
}

/** One-line summary of the loaded file with a button to pick another. */
export function FileSummary({
  file,
  pages,
  encrypted,
  extra,
  onClear,
  disabled,
}: {
  file: File;
  pages?: number | null;
  encrypted?: boolean;
  extra?: ReactNode;
  onClear: () => void;
  disabled?: boolean;
}) {
  return (
    <Card padded={false} className="flex items-center gap-3 px-3 py-2.5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
        <FileText className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100" title={file.name}>
          {file.name}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
          <span>{formatBytes(file.size)}</span>
          {pages ? <span>· {pagesLabel(pages)}</span> : null}
          {encrypted ? (
            <Badge tone="amber">
              <Lock className="size-3" aria-hidden /> Protected
            </Badge>
          ) : null}
          {extra}
        </p>
      </div>
      <Button size="sm" variant="ghost" icon={<X />} onClick={onClear} disabled={disabled} aria-label={`Remove ${file.name} and choose another file`}>
        <span className="hidden sm:inline">Change file</span>
      </Button>
    </Card>
  );
}

export function LoadingCard({ label = "Opening the PDF…" }: { label?: string }) {
  return (
    <Card className="flex items-center gap-3">
      <Spinner />
      <span className="text-sm text-zinc-600 dark:text-zinc-400">{label}</span>
    </Card>
  );
}

/** Explains that an encrypted PDF must be unlocked before it can be edited. */
export function EncryptedNotice({ action = "edited" }: { action?: string }) {
  return (
    <Alert tone="warning" title="This PDF is protected">
      It has an open password or permission restrictions, so it can&apos;t be {action} here. Remove the protection with{" "}
      <a href={UNLOCK_PATH} className="font-medium underline underline-offset-2">
        Unlock PDF
      </a>{" "}
      (you&apos;ll need the password if it asks for one), then load the unlocked copy.
    </Alert>
  );
}

/** Password form shown when pdf.js needs a password to open the file. */
export function PasswordPrompt({ error, onSubmit, busy }: { error?: string | null; onSubmit: (password: string) => void; busy?: boolean }) {
  const [pw, setPw] = useState("");
  return (
    <Card>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (pw) onSubmit(pw);
        }}
      >
        <div>
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">This PDF needs a password to open</p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">The password is only used in your browser to read the file.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input type="password" aria-label="PDF password" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" />
          <Button type="submit" loading={busy} disabled={!pw}>
            Open
          </Button>
        </div>
        {error && !/needs a password|password-protected/i.test(error) ? (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}
      </form>
    </Card>
  );
}

export interface OutputFile {
  name: string;
  blob: Blob;
  note?: string;
}

function OutputRow({ f, primary }: { f: OutputFile; primary: boolean }) {
  const isPdf = f.blob.type === "application/pdf";
  const url = useObjectUrl(isPdf ? f.blob : null);
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 p-2.5 dark:border-zinc-800">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500 dark:bg-zinc-800">
        <FileText className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100" title={f.name}>
          {f.name}
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {formatBytes(f.blob.size)}
          {f.note ? ` · ${f.note}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[10px] px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800 [&_svg]:size-3.5"
          >
            <ExternalLink aria-hidden /> Open
          </a>
        )}
        <DownloadButton filename={f.name} getBlob={() => f.blob} variant={primary ? "primary" : "outline"} />
      </div>
    </li>
  );
}

/** Output list with downloads, a ZIP for several files and an optional size comparison. */
export function ResultPanel({
  files,
  originalSize,
  zipName = "pdf-files.zip",
  heading,
  children,
}: {
  files: OutputFile[];
  originalSize?: number;
  zipName?: string;
  heading?: ReactNode;
  children?: ReactNode;
}) {
  if (files.length === 0) return null;
  const total = files.reduce((s, f) => s + f.blob.size, 0);
  const change = originalSize ? ((total - originalSize) / originalSize) * 100 : null;
  return (
    <section aria-live="polite" className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 sm:p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{heading ?? (files.length === 1 ? "Your file is ready" : `${files.length} files are ready`)}</p>
          {originalSize && change !== null ? (
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              {formatBytes(originalSize)} → {formatBytes(total)}{" "}
              <span className={cn("font-medium", change < 0 ? "text-emerald-700 dark:text-emerald-400" : "text-zinc-600 dark:text-zinc-400")}>
                ({change <= 0 ? "−" : "+"}
                {formatPercent(Math.abs(change), 1)})
              </span>
            </p>
          ) : null}
        </div>
        {files.length > 1 && (
          <DownloadButton
            filename={zipName}
            label="Download all (.zip)"
            variant="primary"
            getBlob={() => zipFiles(files.map((f) => ({ name: f.name, data: f.blob })))}
          />
        )}
      </div>
      {children}
      <ul className="flex max-h-[420px] flex-col gap-2 overflow-y-auto">
        {files.map((f, i) => (
          <OutputRow key={`${f.name}-${i}`} f={f} primary={files.length === 1} />
        ))}
      </ul>
    </section>
  );
}

/**
 * The usual single-PDF flow: drop area → loading → errors / protected-file
 * notice → the tool itself. `editable` tools refuse encrypted files and point
 * to Unlock PDF; read-only tools ask for the password instead.
 */
export function PdfFileGate({
  pdf,
  editable = true,
  action = "edited",
  dropLabel,
  dropHint,
  onChange,
  busy,
  summaryExtra,
  children,
}: {
  pdf: PdfFileHandle;
  editable?: boolean;
  action?: string;
  dropLabel?: ReactNode;
  dropHint?: ReactNode;
  /** Called when a new file is chosen or the file is removed, so the tool can clear its state. */
  onChange?: () => void;
  busy?: boolean;
  summaryExtra?: ReactNode;
  children: (loaded: LoadedPdf) => ReactNode;
}) {
  if (pdf.status === "empty" || !pdf.file) {
    return (
      <PdfDrop
        label={dropLabel}
        hint={dropHint}
        onFiles={(files) => {
          onChange?.();
          void pdf.open(files[0]);
        }}
      />
    );
  }
  const file = pdf.file;
  const loaded = pdf.status === "ready" ? pdf.pdf : null;
  return (
    <div className="flex flex-col gap-4">
      <FileSummary
        file={file}
        pages={loaded?.numPages}
        encrypted={loaded?.encrypted || (pdf.status === "error" && pdf.needsPassword)}
        extra={summaryExtra}
        disabled={busy}
        onClear={() => {
          onChange?.();
          pdf.reset();
        }}
      />
      {pdf.status === "loading" && <LoadingCard />}
      {pdf.status === "error" &&
        (pdf.needsPassword ? (
          editable ? (
            <EncryptedNotice action={action} />
          ) : (
            <PasswordPrompt error={pdf.error} onSubmit={(pw) => void pdf.open(file, pw)} />
          )
        ) : (
          <Alert tone="error">{pdf.error}</Alert>
        ))}
      {loaded && editable && loaded.encrypted ? <EncryptedNotice action={action} /> : null}
      {loaded && (!editable || !loaded.encrypted) ? children(loaded) : null}
    </div>
  );
}

/** Progress bar with a Cancel button while a job runs, and its error afterwards. */
export function JobStatus({ job }: { job: Job }) {
  return (
    <>
      {job.progress && (
        <div className="flex items-end gap-3">
          <Progress className="flex-1" value={job.progress.pct} label={job.progress.label ?? "Working…"} />
          <Button size="sm" variant="outline" onClick={job.cancel}>
            Cancel
          </Button>
        </div>
      )}
      {job.error && <Alert tone="error">{job.error}</Alert>}
    </>
  );
}

/** Password field with a show/hide button. */
export function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete = "new-password",
  invalid,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  invalid?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        spellCheck={false}
        aria-invalid={invalid ? true : undefined}
        className="pr-10"
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 [&_svg]:size-4"
      >
        {show ? <EyeOff /> : <Eye />}
      </button>
    </div>
  );
}

/** Undo / Redo buttons (the keyboard shortcuts come from useHistoryState). */
export function UndoRedo({ canUndo, canRedo, onUndo, onRedo }: { canUndo: boolean; canRedo: boolean; onUndo: () => void; onRedo: () => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <Button size="sm" variant="outline" icon={<Undo2 />} onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
        Undo
      </Button>
      <Button size="sm" variant="outline" icon={<Redo2 />} onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
        Redo
      </Button>
    </div>
  );
}

/** Primary action row: main button, optional extras and a reset button. */
export function ActionRow({ children, onReset, busy }: { children: ReactNode; onReset?: () => void; busy?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {children}
      {onReset && !busy ? (
        <Button variant="ghost" icon={<RotateCcw />} onClick={onReset}>
          Start over
        </Button>
      ) : null}
    </div>
  );
}
