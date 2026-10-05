"use client";

import Link from "next/link";
import { Clock, Search, Star } from "lucide-react";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { openSearch } from "./search-modal";
import type { SavedTool } from "./tool-frame";

export function HeroSearchButton() {
  return (
    <button
      type="button"
      onClick={openSearch}
      className="group flex w-full items-center gap-3 rounded-2xl border border-zinc-300 bg-white px-5 py-4 text-left text-base text-zinc-500 shadow-lg shadow-zinc-200/50 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:shadow-none dark:hover:border-zinc-600"
    >
      <Search className="size-5 text-zinc-400 transition-colors group-hover:text-zinc-700 dark:group-hover:text-zinc-200" />
      <span className="flex-1">What do you need to do? Try “merge pdf” or “emi calculator”</span>
      <kbd className="hidden rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-medium sm:inline dark:border-zinc-700 dark:bg-zinc-800">⌘K</kbd>
    </button>
  );
}

function ToolChips({ title, icon, tools }: { title: string; icon: React.ReactNode; tools: SavedTool[] }) {
  return (
    <div>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {icon}
        {title}
      </h2>
      <ul className="flex flex-wrap gap-2">
        {tools.map((t) => (
          <li key={`${t.studio}/${t.slug}`}>
            <Link
              href={`/${t.studio}/${t.slug}`}
              className="inline-flex rounded-xl border border-zinc-200 px-3 py-1.5 text-sm text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RecentAndFavorites() {
  const [recent] = useLocalStorageState<SavedTool[]>("recent", []);
  const [favorites] = useLocalStorageState<SavedTool[]>("favorites", []);
  if (recent.length === 0 && favorites.length === 0) return null;
  return (
    <section className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
      {favorites.length > 0 && <ToolChips title="Your favorites" icon={<Star className="size-4 text-amber-500" />} tools={favorites} />}
      {recent.length > 0 && <ToolChips title="Recently used" icon={<Clock className="size-4 text-zinc-400" />} tools={recent} />}
    </section>
  );
}
