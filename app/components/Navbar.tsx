"use client";

import { useState } from "react";
import Link from "next/link";
import { Layers, Menu, Search, ShieldCheck, Wrench, X } from "lucide-react";
import { openSearch } from "@/components/site/search-modal";
import { ThemeToggle } from "@/components/site/theme";

const LINKS = [
  { href: "/studios", label: "Studios", icon: Layers },
  { href: "/privacy", label: "Privacy", icon: ShieldCheck },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200 bg-white/80 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900">
            <Wrench className="size-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">ToolNest</span>
        </Link>

        <button
          type="button"
          onClick={openSearch}
          className="hidden h-10 w-80 items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-500 transition-colors hover:bg-zinc-100 md:flex lg:w-96 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          <Search className="size-4" />
          <span className="flex-1 text-left">Search 2,700+ tools…</span>
          <kbd className="rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px] font-medium dark:border-zinc-700 dark:bg-zinc-800">⌘K</kbd>
        </button>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-900 dark:hover:text-white"
            >
              <Icon className="size-4 text-zinc-400" />
              {label}
            </Link>
          ))}
          <ThemeToggle />
        </nav>

        <div className="flex items-center gap-1 md:hidden">
          <button type="button" onClick={openSearch} aria-label="Search" className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900">
            <Search className="size-5" />
          </button>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <nav className="space-y-1 border-t border-zinc-200 px-4 py-3 md:hidden dark:border-zinc-800">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
            >
              <Icon className="size-4 text-zinc-400" />
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
