"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { toolPath } from "@/lib/site";

export interface BrowserTool {
  slug: string;
  name: string;
  description: string;
  category: string;
  keywords: string;
}

export function StudioBrowser({ studio, tools }: { studio: string; tools: BrowserTool[] }) {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle
      ? tools.filter((t) => `${t.name} ${t.description} ${t.keywords} ${t.category}`.toLowerCase().includes(needle))
      : tools;
    const map = new Map<string, BrowserTool[]>();
    for (const t of list) map.set(t.category, [...(map.get(t.category) ?? []), t]);
    return Array.from(map.entries());
  }, [q, tools]);

  return (
    <div className="flex flex-col gap-8">
      <label className="relative block max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${tools.length} tools…`}
          aria-label="Search tools in this studio"
          className="h-11 w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-sm focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-800 dark:bg-zinc-950"
        />
      </label>
      {groups.length === 0 && <p className="text-sm text-zinc-500">No tools match “{q}”.</p>}
      {groups.map(([category, list]) => (
        <section key={category}>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
            {category} <span className="font-normal normal-case text-zinc-400">· {list.length}</span>
          </h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((t) => (
              <li key={t.slug}>
                <Link
                  href={toolPath(studio, t.slug)}
                  className="flex h-full flex-col gap-1 rounded-xl border border-zinc-200 p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{t.name}</span>
                  <span className="line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{t.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
