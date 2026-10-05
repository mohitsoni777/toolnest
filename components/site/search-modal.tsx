"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Layers, Search, X } from "lucide-react";
import type Fuse from "fuse.js";
import { cn } from "@/lib/cn";

/** [studio, slug, name, description, keywords, category] */
type ToolRow = [string, string, string, string, string, string];
/** [slug, name, description] */
type StudioRow = [string, string, string];

interface Item {
  kind: "tool" | "studio";
  href: string;
  name: string;
  description: string;
  studioName: string;
  keywords: string;
  category: string;
}

export const OPEN_SEARCH_EVENT = "toolnest:open-search";

export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}

let indexPromise: Promise<Item[]> | null = null;
function loadIndex(): Promise<Item[]> {
  if (!indexPromise) {
    indexPromise = fetch("/search-index.json")
      .then((r) => r.json() as Promise<{ s: StudioRow[]; t: ToolRow[] }>)
      .then(({ s, t }) => {
        const studioName = new Map(s.map(([slug, name]) => [slug, name]));
        return [
          ...s.map(([slug, name, description]) => ({ kind: "studio" as const, href: `/${slug}`, name, description, studioName: "Studio", keywords: "", category: "" })),
          ...t.map(([studio, slug, name, description, keywords, category]) => ({
            kind: "tool" as const,
            href: `/${studio}/${slug}`,
            name,
            description,
            studioName: studioName.get(studio) ?? studio,
            keywords,
            category,
          })),
        ];
      })
      .catch((e) => {
        indexPromise = null;
        throw e;
      });
  }
  return indexPromise;
}

export function SearchModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [fuse, setFuse] = useState<Fuse<Item> | null>(null);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    if (!items) {
      Promise.all([loadIndex(), import("fuse.js")])
        .then(([list, mod]) => {
          setItems(list);
          setFuse(
            new mod.default(list, {
              keys: [
                { name: "name", weight: 3 },
                { name: "keywords", weight: 2 },
                { name: "category", weight: 1 },
                { name: "description", weight: 1 },
                { name: "studioName", weight: 0.5 },
              ],
              threshold: 0.35,
              ignoreLocation: true,
            }),
          );
        })
        .catch(() => setFailed(true));
    }
    return () => clearTimeout(t);
  }, [open, items]);

  const results = useMemo<Item[]>(() => {
    const q = query.trim();
    if (!items) return [];
    if (!q) return items.filter((i) => i.kind === "studio").slice(0, 8);
    return fuse ? fuse.search(q, { limit: 30 }).map((r) => r.item) : [];
  }, [query, items, fuse]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };
  const go = (item: Item | undefined) => {
    if (!item) return;
    close();
    router.push(item.href);
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-950/50 px-4 pt-[10vh] backdrop-blur-sm" onClick={close} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search tools"
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
          <Search className="size-5 shrink-0 text-zinc-400" aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") go(results[active]);
            }}
            placeholder="Search 2,700+ tools — try “merge pdf”, “emi”, “json”…"
            aria-label="Search tools"
            className="h-14 flex-1 bg-transparent text-base text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
          />
          <button type="button" onClick={close} aria-label="Close search" className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800">
            <X className="size-4" />
          </button>
        </div>
        <ul className="max-h-[60vh] overflow-y-auto p-2" role="listbox">
          {failed && <li className="px-3 py-6 text-center text-sm text-zinc-500">Search could not load. Check your connection and try again.</li>}
          {!failed && !items && <li className="px-3 py-6 text-center text-sm text-zinc-500">Loading…</li>}
          {items && query.trim() && results.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-zinc-500">No tools match “{query}”.</li>
          )}
          {items && !query.trim() && <li className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-zinc-400">Studios</li>}
          {results.map((r, i) => (
            <li key={r.href} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left",
                  i === active ? "bg-zinc-100 dark:bg-zinc-900" : "hover:bg-zinc-50 dark:hover:bg-zinc-900/60",
                )}
              >
                {r.kind === "studio" ? <Layers className="size-4 shrink-0 text-zinc-400" /> : <Search className="size-4 shrink-0 text-zinc-300 dark:text-zinc-600" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{r.name}</span>
                  <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {r.kind === "tool" ? `${r.studioName} · ` : ""}
                    {r.description}
                  </span>
                </span>
                {i === active && <CornerDownLeft className="size-4 shrink-0 text-zinc-400" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
