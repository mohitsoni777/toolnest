"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { Button, CopyButton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pathKey, type JNode } from "./json-core";
import { describeNode } from "./tree-search";

const PAGE = 200;

interface TreeState {
  baseDepth: number;
  overrides: ReadonlyMap<string, boolean>;
  forceOpen: ReadonlySet<string>;
  limits: ReadonlyMap<string, number>;
  selected: string | null;
  current: string | null;
  matchSet: ReadonlySet<string>;
  toggle: (path: string, open: boolean) => void;
  select: (path: string, node: JNode) => void;
  more: (path: string) => void;
}

function isOpen(s: TreeState, path: string, depth: number): boolean {
  if (s.forceOpen.has(path)) return true;
  return s.overrides.get(path) ?? depth < s.baseDepth;
}

function Preview({ node }: { node: JNode }) {
  switch (node.kind) {
    case "string": {
      const v = node.value.length > 160 ? `${node.value.slice(0, 160)}…` : node.value;
      return <span className="break-all text-emerald-700 dark:text-emerald-300">{JSON.stringify(v)}</span>;
    }
    case "number":
      return <span className="text-amber-700 dark:text-amber-300">{node.raw}</span>;
    case "literal":
      return <span className="text-violet-700 dark:text-violet-300">{node.raw}</span>;
    case "array":
      return <span className="text-zinc-500">{node.items.length ? `[ ${node.items.length} ${node.items.length === 1 ? "item" : "items"} ]` : "[ ]"}</span>;
    case "object":
      return <span className="text-zinc-500">{node.members.length ? `{ ${node.members.length} ${node.members.length === 1 ? "key" : "keys"} }` : "{ }"}</span>;
  }
}

interface RowProps {
  node: JNode;
  label: string | null;
  path: string;
  depth: number;
  s: TreeState;
}

function TreeRow({ node, label, path, depth, s }: RowProps) {
  const children: { node: JNode; label: string; path: string }[] =
    node.kind === "object"
      ? node.members.map((m) => ({ node: m.value, label: m.key, path: pathKey(path, m.key) }))
      : node.kind === "array"
        ? node.items.map((x, i) => ({ node: x, label: String(i), path: `${path}[${i}]` }))
        : [];
  const branch = children.length > 0;
  const open = branch && isOpen(s, path, depth);
  const limit = s.limits.get(path) ?? PAGE;
  const isMatch = s.matchSet.has(path);
  return (
    <li role="none">
      <div
        role="treeitem"
        aria-level={depth + 1}
        aria-expanded={branch ? open : undefined}
        aria-selected={s.selected === path}
        data-path={path}
        tabIndex={s.selected === path || (s.selected === null && depth === 0) ? 0 : -1}
        onClick={() => {
          s.select(path, node);
          if (branch) s.toggle(path, !open);
        }}
        className={cn(
          "flex cursor-pointer items-baseline gap-1 rounded-md py-0.5 pr-2 font-mono text-[13px] leading-5 outline-none hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:hover:bg-zinc-800/70",
          s.selected === path && "bg-blue-50 dark:bg-blue-950/40",
          s.current === path && "ring-2 ring-yellow-400",
          isMatch && "bg-yellow-100/70 dark:bg-yellow-500/20",
        )}
        style={{ paddingLeft: depth * 16 + 4 }}
      >
        <span className="inline-flex size-4 shrink-0 items-center self-center text-zinc-400">{branch ? open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" /> : null}</span>
        {label !== null && <span className={cn("shrink-0", node.kind === "object" || node.kind === "array" ? "text-sky-700 dark:text-sky-300" : "text-sky-700 dark:text-sky-300")}>{label}</span>}
        {label !== null && <span className="shrink-0 text-zinc-400">:</span>}
        <Preview node={node} />
      </div>
      {open && (
        <ul role="group" className="m-0 list-none p-0">
          {children.slice(0, limit).map((c) => (
            <TreeRow key={c.path} node={c.node} label={c.label} path={c.path} depth={depth + 1} s={s} />
          ))}
          {children.length > limit && (
            <li role="none" style={{ paddingLeft: (depth + 1) * 16 + 24 }} className="py-1">
              <button type="button" onClick={() => s.more(path)} className="text-xs font-medium text-blue-700 underline underline-offset-2 dark:text-blue-300">
                Show {Math.min(PAGE, children.length - limit)} more of {children.length - limit} remaining
              </button>
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

export interface JsonTreeProps {
  root: JNode;
  /** Paths to open because they contain a search match. */
  forceOpen?: ReadonlySet<string>;
  matches?: string[];
  /** Index into `matches` that is currently focused. */
  currentMatch?: number;
  maxHeight?: number;
}

/** Collapsible JSON tree with keyboard navigation (arrow keys, Home, End, Enter). */
export function JsonTree({ root, forceOpen, matches = [], currentMatch = -1, maxHeight = 460 }: JsonTreeProps) {
  const [baseDepth, setBaseDepth] = useState(2);
  const [overrides, setOverrides] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [limits, setLimits] = useState<ReadonlyMap<string, number>>(new Map());
  const [selected, setSelected] = useState<{ path: string; desc: string } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const matchSet = new Set(matches);
  const current = currentMatch >= 0 ? (matches[currentMatch] ?? null) : null;

  const state: TreeState = {
    baseDepth,
    overrides,
    forceOpen: forceOpen ?? new Set(),
    limits,
    selected: selected?.path ?? null,
    current,
    matchSet,
    toggle: (path, open) => setOverrides((p) => new Map(p).set(path, open)),
    select: (path, node) => setSelected({ path, desc: describeNode(node) }),
    more: (path) => setLimits((p) => new Map(p).set(path, (p.get(path) ?? PAGE) + PAGE)),
  };

  useEffect(() => {
    if (!current || !box.current) return;
    const el = Array.from(box.current.querySelectorAll<HTMLElement>("[data-path]")).find((x) => x.dataset.path === current);
    if (el) box.current.scrollTop = Math.max(0, el.offsetTop - box.current.clientHeight / 2);
  }, [current]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="treeitem"]'));
    const idx = items.indexOf(document.activeElement as HTMLElement);
    if (idx < 0) return;
    const el = items[idx];
    const path = el.dataset.path ?? "";
    const level = Number(el.getAttribute("aria-level"));
    const expanded = el.getAttribute("aria-expanded");
    const go = (t: HTMLElement | undefined) => {
      if (t) {
        e.preventDefault();
        t.focus();
        setSelected((p) => (p?.path === t.dataset.path ? p : { path: t.dataset.path ?? "", desc: "" }));
      }
    };
    switch (e.key) {
      case "ArrowDown":
        return go(items[idx + 1]);
      case "ArrowUp":
        return go(items[idx - 1]);
      case "Home":
        return go(items[0]);
      case "End":
        return go(items[items.length - 1]);
      case "ArrowRight":
        if (expanded === "false") {
          e.preventDefault();
          state.toggle(path, true);
        } else if (expanded === "true") go(items[idx + 1]);
        return;
      case "ArrowLeft":
        if (expanded === "true") {
          e.preventDefault();
          state.toggle(path, false);
        } else {
          for (let k = idx - 1; k >= 0; k--) {
            if (Number(items[k].getAttribute("aria-level")) < level) return go(items[k]);
          }
        }
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        if (expanded !== null) state.toggle(path, expanded === "false");
        return;
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">Tree view</span>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" icon={<ChevronsDownUp />} onClick={() => { setBaseDepth(1); setOverrides(new Map()); }}>
            <span className="hidden sm:inline">Collapse all</span>
            <span className="sr-only sm:hidden">Collapse all</span>
          </Button>
          <Button size="sm" variant="ghost" icon={<ChevronsUpDown />} onClick={() => { setBaseDepth(Number.POSITIVE_INFINITY); setOverrides(new Map()); }}>
            <span className="hidden sm:inline">Expand all</span>
            <span className="sr-only sm:hidden">Expand all</span>
          </Button>
        </div>
      </div>
      <div ref={box} className="relative overflow-auto bg-white p-2 dark:bg-zinc-950" style={{ maxHeight, minHeight: 120 }} onKeyDown={onKeyDown}>
        <ul role="tree" aria-label="JSON tree" className="m-0 w-max min-w-full list-none p-0">
          <TreeRow node={root} label={null} path="$" depth={0} s={state} />
        </ul>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
        <span className="min-w-0 truncate font-mono text-zinc-600 dark:text-zinc-300" title={selected?.path}>
          {selected ? <>Path: {selected.path}{selected.desc ? ` · ${selected.desc}` : ""}</> : "Click or focus a node to see its path."}
        </span>
        <CopyButton text={selected?.path ?? ""} label="Copy path" variant="ghost" disabled={!selected} />
      </div>
    </div>
  );
}
