"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { Upload } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatBytes } from "@/lib/format";

export interface DropzoneProps {
  /** Same syntax as <input accept>, e.g. ".pdf,application/pdf" or "image/*". */
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  onFiles: (files: File[]) => void;
  label?: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
  compact?: boolean;
  /** Also accept files pasted with Ctrl/Cmd+V while the dropzone is focused. */
  allowPaste?: boolean;
  /** Small privacy line under the hint. Default "Files stay on your device."; pass a note for tools that upload. */
  privacyNote?: ReactNode;
  className?: string;
}

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith(".")) return name.endsWith(rule);
      if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

export function Dropzone({
  accept,
  multiple = false,
  maxSizeMB,
  onFiles,
  label,
  hint,
  disabled,
  compact = false,
  allowPaste = false,
  privacyNote = "Files stay on your device.",
  className,
}: DropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const take = (list: FileList | File[] | null) => {
    if (!list) return;
    const files = Array.from(list);
    if (files.length === 0) return;
    const rejectedType = files.filter((f) => !matchesAccept(f, accept));
    const tooBig = maxSizeMB ? files.filter((f) => f.size > maxSizeMB * 1024 * 1024) : [];
    const ok = files.filter((f) => matchesAccept(f, accept) && (!maxSizeMB || f.size <= maxSizeMB * 1024 * 1024));
    const msgs: string[] = [];
    if (rejectedType.length) msgs.push(`${rejectedType.map((f) => f.name).join(", ")}: unsupported file type.`);
    if (tooBig.length) msgs.push(`${tooBig.map((f) => `${f.name} (${formatBytes(f.size)})`).join(", ")}: larger than ${maxSizeMB} MB.`);
    setError(msgs.length ? msgs.join(" ") : null);
    if (ok.length) onFiles(multiple ? ok : ok.slice(0, 1));
  };

  return (
    <div className={className}>
      <label
        htmlFor={inputId}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onPaste={
          allowPaste
            ? (e) => {
                const files = Array.from(e.clipboardData.files);
                if (files.length) {
                  e.preventDefault();
                  take(files);
                }
              }
            : undefined
        }
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!disabled) take(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
          compact ? "px-4 py-5" : "px-6 py-10",
          over
            ? "border-zinc-900 bg-zinc-50 dark:border-white dark:bg-zinc-900"
            : "border-zinc-300 hover:border-zinc-400 hover:bg-zinc-50/70 dark:border-zinc-700 dark:hover:border-zinc-600 dark:hover:bg-zinc-900/50",
          disabled && "pointer-events-none opacity-50",
        )}
      >
        <Upload className={cn("text-zinc-400", compact ? "size-5" : "size-7")} aria-hidden />
        <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
          {label ?? (multiple ? "Drop files here or click to choose" : "Drop a file here or click to choose")}
        </span>
        {hint && <span className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</span>}
        <span className="text-[11px] text-zinc-400">{privacyNote}</span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          className="sr-only"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => {
            take(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
