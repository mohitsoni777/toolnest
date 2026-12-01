import type { Metadata } from "next";
import Link from "next/link";
import { TOOLS_BY_STUDIO } from "@/features/catalog.generated";
import { ACCENT_TEXT } from "@/lib/studios";
import { availableStudios } from "@/lib/catalog";
import { toolPath } from "@/lib/site";
import { cn } from "@/lib/cn";
import { ToolIcon } from "@/components/site/tool-icon";

export const metadata: Metadata = {
  title: "All Studios – Free Browser Tools by Category",
  description: "Find a free tool by name or category. Browse PDF editors, image tools, text utilities, developer tools and calculators in the ToolNest directory.",
  alternates: { canonical: "/studios" },
};

export default function StudiosPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Online tool directory</h1>
      <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
        {availableStudios.length} studios of free tools. Open a category or go straight to a tool.
      </p>
      <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {availableStudios.map((s) => (
          <li key={s.slug}>
            <Link
              href={`/${s.slug}`}
              className="flex items-start gap-4 rounded-2xl border border-zinc-200 p-5 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
            >
              <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-900", ACCENT_TEXT[s.accent])}>
                <ToolIcon name={s.icon} className="size-5" />
              </span>
              <span>
                <span className="block font-medium text-zinc-900 dark:text-zinc-100">{s.name}</span>
                <span className="mt-1 block text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{s.description}</span>
                <span className="mt-2 block text-xs font-medium text-zinc-400">{TOOLS_BY_STUDIO[s.slug]?.length ?? 0} tools</span>
              </span>
            </Link>
            <ul className="mt-2 space-y-1 px-5 pb-4">
              {TOOLS_BY_STUDIO[s.slug].map((tool) => (
                <li key={tool.slug}>
                  <Link href={toolPath(s.slug, tool.slug)} className="text-sm text-zinc-700 hover:underline dark:text-zinc-300">
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
