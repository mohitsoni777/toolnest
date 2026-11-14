"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, WrapText } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import { computeFolds, highlightLines, type Lang, type Token, type TokenClass } from "./highlight";

const ROW = 20;
const MAX_HIGHLIGHT_CHARS = 1_500_000;
const MAX_WRAP_LINES = 4000;

const CLS: Record<TokenClass, string> = {
  k: "text-sky-700 dark:text-sky-300",
  s: "text-emerald-700 dark:text-emerald-300",
  n: "text-amber-700 dark:text-amber-300",
  b: "text-violet-700 dark:text-violet-300",
  p: "text-zinc-500 dark:text-zinc-400",
  t: "text-rose-700 dark:text-rose-300",
  c: "italic text-zinc-400 dark:text-zinc-500",
  e: "text-orange-600 dark:text-orange-300",
};

interface MarkToken extends Token {
  mark?: boolean;
}

function markTokens(tokens: Token[], term: string): MarkToken[] {
  const full = tokens.map((t) => t.text).join("");
  const lower = full.toLowerCase();
  if (!term || !lower.includes(term)) return tokens;
  const ranges: [number, number][] = [];
  for (let at = lower.indexOf(term); at >= 0; at = lower.indexOf(term, at + term.length)) ranges.push([at, at + term.length]);
  const out: MarkToken[] = [];
  let pos = 0;
  for (const t of tokens) {
    const end = pos + t.text.length;
    let cur = pos;
    for (const [a, b] of ranges) {
      if (b <= cur || a >= end) continue;
      const s = Math.max(a, cur);
      const e = Math.min(b, end);
      if (s > cur) out.push({ text: t.text.slice(cur - pos, s - pos), cls: t.cls });
      out.push({ text: t.text.slice(s - pos, e - pos), cls: t.cls, mark: true });
      cur = e;
    }
    if (cur < end) out.push({ text: t.text.slice(cur - pos), cls: t.cls });
    pos = end;
  }
  return out;
}

export interface CodeViewerProps {
  code: string;
  lang: Lang;
  label?: ReactNode;
  /** Right-aligned buttons in the header, e.g. copy and download. */
  actions?: ReactNode;
  maxHeight?: number;
  /** Case-insensitive text to highlight; folding is disabled while searching. */
  searchTerm?: string;
  /** 1-based line to scroll to. */
  focusLine?: number | null;
  errorLine?: number | null;
  foldable?: boolean;
  emptyText?: string;
  className?: string;
}

/** Read-only code with line numbers, syntax colors, word wrap, folding and fast scrolling for big output. */
export function CodeViewer({ code, lang, label, actions, maxHeight = 460, searchTerm = "", focusLine = null, errorLine = null, foldable = true, emptyText = "Result appears here.", className }: CodeViewerProps) {
  const [wrap, setWrap] = useState(false);
  const [collapsed, setCollapsed] = useState<ReadonlySet<number>>(new Set());
  const [scrollTop, setScrollTop] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const lines = code === "" ? [] : code.split("\n");
  const term = searchTerm.toLowerCase();
  const highlightable = code.length <= MAX_HIGHLIGHT_CHARS;
  const tokenLines = highlightable ? highlightLines(code, lang) : null;
  const folds = foldable && !term ? computeFolds(lines) : new Map<number, number>();
  const live = new Set<number>();
  for (const s of collapsed) if (folds.has(s)) live.add(s);

  const visible: number[] = [];
  for (let i = 0; i < lines.length; ) {
    visible.push(i);
    const end = live.has(i) ? folds.get(i) : undefined;
    i = end === undefined ? i + 1 : end + 1;
  }

  const plain = wrap && visible.length > MAX_WRAP_LINES;
  const virtual = !wrap && visible.length > 300;
  let first = 0;
  let last = visible.length;
  if (virtual) {
    first = Math.max(0, Math.floor(scrollTop / ROW) - 15);
    last = Math.min(visible.length, Math.ceil((scrollTop + maxHeight) / ROW) + 15);
  }

  useEffect(() => {
    if (!focusLine || !box.current) return;
    const el = box.current;
    const pos = visible.indexOf(focusLine - 1);
    if (pos < 0) return;
    if (!wrap) el.scrollTop = Math.max(0, pos * ROW - el.clientHeight / 2);
    else {
      const row = el.querySelector<HTMLElement>(`[data-line="${focusLine}"]`);
      if (row) el.scrollTop = Math.max(0, row.offsetTop - el.clientHeight / 2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusLine, wrap]);

  const toggle = (line: number) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(line)) next.delete(line);
      else next.add(line);
      return next;
    });

  const renderRow = (idx: number) => {
    const folded = live.has(idx);
    const foldEnd = folds.get(idx);
    const tokens: MarkToken[] = tokenLines ? (term ? markTokens(tokenLines[idx], term) : tokenLines[idx]) : term ? markTokens([{ text: lines[idx] }], term) : [{ text: lines[idx] }];
    const isError = errorLine === idx + 1;
    return (
      <div
        key={idx}
        data-line={idx + 1}
        className={cn("flex", wrap ? "min-h-5" : "h-5", isError && "bg-red-100 dark:bg-red-950/50")}
        style={virtual ? { height: ROW } : undefined}
      >
        <span className="sticky left-0 z-[1] flex w-[4.5rem] shrink-0 select-none items-center justify-end gap-0.5 border-r border-zinc-200 bg-zinc-50 pr-2 font-mono text-[11px] text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900">
          {foldEnd !== undefined ? (
            <button
              type="button"
              aria-label={folded ? `Expand lines ${idx + 2} to ${foldEnd + 1}` : `Collapse lines ${idx + 2} to ${foldEnd + 1}`}
              aria-expanded={!folded}
              onClick={() => toggle(idx)}
              className="inline-flex size-4 items-center justify-center rounded hover:bg-zinc-200 dark:hover:bg-zinc-700"
            >
              {folded ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
            </button>
          ) : (
            <span className="size-4" />
          )}
          <span className="tabular-nums">{idx + 1}</span>
        </span>
        <span className={cn("px-3 font-mono text-[13px] leading-5", wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre")}>
          {tokens.length === 0 ? " " : tokens.map((t, k) => (
            <span key={k} className={cn(t.cls && CLS[t.cls], t.mark && "rounded-sm bg-yellow-200 text-zinc-900 dark:bg-yellow-500/40 dark:text-white")}>
              {t.text}
            </span>
          ))}
          {folded && foldEnd !== undefined && (
            <span className="ml-2 rounded bg-zinc-200 px-1.5 text-[11px] text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300">… {foldEnd - idx} lines</span>
          )}
        </span>
      </div>
    );
  };

  const hasFolds = folds.size > 0;
  return (
    <div className={cn("overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">{label}</span>
        <div className="flex flex-wrap items-center gap-1">
          <Button size="sm" variant={wrap ? "secondary" : "ghost"} icon={<WrapText />} aria-pressed={wrap} onClick={() => setWrap((w) => !w)}>
            Wrap
          </Button>
          {hasFolds && (
            <>
              <Button size="sm" variant="ghost" icon={<ChevronsDownUp />} onClick={() => setCollapsed(new Set(folds.keys()))} aria-label="Collapse all">
                <span className="hidden sm:inline">Collapse all</span>
              </Button>
              <Button size="sm" variant="ghost" icon={<ChevronsUpDown />} onClick={() => setCollapsed(new Set())} aria-label="Expand all">
                <span className="hidden sm:inline">Expand all</span>
              </Button>
            </>
          )}
          {actions}
        </div>
      </div>
      <div
        ref={box}
        tabIndex={0}
        role="region"
        aria-label={typeof label === "string" ? label : "Code output"}
        className="relative overflow-auto bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500/50 dark:bg-zinc-950"
        style={{ maxHeight, minHeight: 120 }}
        onScroll={virtual ? (e) => setScrollTop(e.currentTarget.scrollTop) : undefined}
      >
        {lines.length === 0 ? (
          <p className="p-3 text-sm text-zinc-400">{emptyText}</p>
        ) : plain ? (
          <pre className="whitespace-pre-wrap break-words p-3 font-mono text-[13px] leading-5 text-zinc-800 dark:text-zinc-200">{code}</pre>
        ) : virtual ? (
          <div className="w-max min-w-full" style={{ height: visible.length * ROW, position: "relative" }}>
            <div style={{ position: "absolute", top: first * ROW, left: 0, right: 0 }}>{visible.slice(first, last).map(renderRow)}</div>
          </div>
        ) : (
          <div className={cn(wrap ? "w-full" : "w-max min-w-full")}>{visible.map(renderRow)}</div>
        )}
      </div>
      {(!highlightable || plain) && (
        <p className="border-t border-zinc-200 px-3 py-1 text-[11px] text-zinc-500 dark:border-zinc-800">
          {!highlightable ? "Large output: colors are off to keep the page fast." : "Large output: line numbers are off while wrapping."}
        </p>
      )}
    </div>
  );
}

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  errorLine?: number | null;
  placeholder?: string;
  height?: number;
  /** Ctrl/Cmd+Enter */
  onRun?: () => void;
  /** Ctrl/Cmd+Shift+Enter */
  onCopyOutput?: () => void;
  /** Called with the file text when a file is dropped on the editor. */
  onDropFile?: (text: string, name: string) => void;
  onDropError?: (message: string) => void;
  footer?: ReactNode;
}

const LH = 20;

/** Plain textarea with line numbers, an error-line band, a caret position readout and file drop. */
export function CodeEditor({ value, onChange, label, errorLine = null, placeholder, height = 380, onRun, onCopyOutput, onDropFile, onDropError, footer }: CodeEditorProps) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const [caret, setCaret] = useState({ line: 1, col: 1 });
  const [dragging, setDragging] = useState(false);

  let lineCount = 1;
  for (let i = value.indexOf("\n"); i >= 0; i = value.indexOf("\n", i + 1)) lineCount++;
  const numbers = Array.from({ length: lineCount }, (_, i) => i + 1).join("\n");

  const updateCaret = (el: HTMLTextAreaElement) => {
    const pos = el.selectionStart;
    let line = 1;
    let last = -1;
    for (let i = el.value.indexOf("\n"); i >= 0 && i < pos; i = el.value.indexOf("\n", i + 1)) {
      line++;
      last = i;
    }
    setCaret({ line, col: pos - last });
  };

  const readFile = async (f: File) => {
    if (f.size > 20 * 1024 * 1024) {
      onDropError?.("That file is larger than 20 MB. Paste a smaller part instead.");
      return;
    }
    onDropFile?.(await f.text(), f.name);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div
        className={cn(
          "relative overflow-auto rounded-[10px] border bg-white transition-colors dark:bg-zinc-950",
          dragging ? "border-blue-500 ring-2 ring-blue-500/30" : "border-zinc-200 focus-within:border-zinc-400 dark:border-zinc-800 dark:focus-within:border-zinc-600",
        )}
        style={{ height }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void readFile(f);
        }}
      >
        <div className="flex min-h-full" onClick={() => ta.current?.focus()}>
          <pre
            aria-hidden
            className="sticky left-0 z-[1] m-0 w-12 shrink-0 select-none border-r border-zinc-200 bg-zinc-50 px-2 py-2 text-right font-mono text-[11px] text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
            style={{ lineHeight: `${LH}px` }}
          >
            {numbers}
          </pre>
          <div className="relative min-w-0 flex-1">
            {errorLine && errorLine <= lineCount && (
              <div aria-hidden className="pointer-events-none absolute inset-x-0 bg-red-500/15" style={{ top: 8 + (errorLine - 1) * LH, height: LH }} />
            )}
            <textarea
              ref={ta}
              aria-label={label}
              wrap="off"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              value={value}
              placeholder={placeholder}
              onChange={(e) => {
                onChange(e.target.value);
                updateCaret(e.target);
              }}
              onSelect={(e) => updateCaret(e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  if (e.shiftKey) onCopyOutput?.();
                  else onRun?.();
                }
              }}
              className="relative block w-full resize-none overflow-x-auto overflow-y-hidden whitespace-pre bg-transparent px-3 py-2 font-mono text-[13px] text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              style={{ height: lineCount * LH + 16 + 12, lineHeight: `${LH}px` }}
            />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
        <span>
          Ln {caret.line}, Col {caret.col} · {lineCount.toLocaleString("en-US")} {lineCount === 1 ? "line" : "lines"} · {value.length.toLocaleString("en-US")} chars
        </span>
        {footer}
      </div>
    </div>
  );
}
