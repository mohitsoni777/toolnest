"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button, type ButtonSize, type ButtonVariant } from "./button";
import { copyText } from "@/lib/clipboard";
import { downloadBlob } from "@/lib/download";

export interface CopyButtonProps {
  /** Text to copy, or a function that returns it at click time. */
  text: string | (() => string);
  label?: ReactNode;
  copiedLabel?: ReactNode;
  size?: ButtonSize;
  variant?: ButtonVariant;
  disabled?: boolean;
  className?: string;
}

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  size = "sm",
  variant = "outline",
  disabled,
  className,
}: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <Button
      size={size}
      variant={variant}
      disabled={disabled}
      className={className}
      icon={state === "copied" ? <Check /> : <Copy />}
      onClick={async () => {
        const value = typeof text === "function" ? text() : text;
        const ok = await copyText(value);
        setState(ok ? "copied" : "failed");
        setTimeout(() => setState("idle"), 1600);
      }}
    >
      {state === "copied" ? copiedLabel : state === "failed" ? "Copy failed" : label}
    </Button>
  );
}

export interface DownloadButtonProps {
  filename: string | (() => string);
  /** Build the file at click time. */
  getBlob?: () => Blob | Promise<Blob>;
  /** Shortcut for text files. */
  text?: string | (() => string);
  mime?: string;
  label?: ReactNode;
  size?: ButtonSize;
  variant?: ButtonVariant;
  disabled?: boolean;
  className?: string;
  icon?: ReactNode;
}

export function DownloadButton({
  filename,
  getBlob,
  text,
  mime = "text/plain;charset=utf-8",
  label = "Download",
  size = "sm",
  variant = "outline",
  disabled,
  className,
  icon,
}: DownloadButtonProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col">
      <Button
        size={size}
        variant={variant}
        disabled={disabled}
        loading={busy}
        className={className}
        icon={icon ?? <Download />}
        onClick={async () => {
          setError(null);
          setBusy(true);
          try {
            let blob: Blob;
            if (getBlob) blob = await getBlob();
            else blob = new Blob([typeof text === "function" ? text() : text ?? ""], { type: mime });
            downloadBlob(blob, typeof filename === "function" ? filename() : filename);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Download failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {label}
      </Button>
      {error && <span role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</span>}
    </span>
  );
}

/** A wrapping row of action buttons. */
export function ActionBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={"flex flex-wrap items-center gap-2 " + (className ?? "")}>{children}</div>;
}
