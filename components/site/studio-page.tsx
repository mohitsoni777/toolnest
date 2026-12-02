import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import type { ToolMeta } from "@/types/tool";
import { ACCENT_TEXT, getStudio } from "@/lib/studios";
import { SITE_NAME, SITE_URL, studioPath } from "@/lib/site";
import { toolsByStudio } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { ToolIcon } from "./tool-icon";
import { JsonLd } from "./json-ld";
import { StudioBrowser } from "./studio-browser";

export function studioMetadata(studio: string, catalogSize: number): Metadata {
  const info = getStudio(studio);
  if (!info) return {};
  const count = toolsByStudio[studio]?.length ?? catalogSize;
  const title = info.searchTitle ?? info.name;
  return {
    title,
    robots: count ? undefined : { index: false, follow: true },
    description: info.description,
    alternates: { canonical: studioPath(studio) },
    openGraph: { title, description: info.description, url: studioPath(studio), siteName: SITE_NAME, type: "website" },
  };
}

export function StudioPage({ studio, metas }: { studio: string; metas: ToolMeta[] }) {
  const info = getStudio(studio);
  if (!info) notFound();
  const available = metas.filter((tool) => tool.available !== false);
  const tools = available.map((m) => ({ slug: m.slug, name: m.name, description: m.description, category: m.category || "Other", keywords: m.keywords.join(" ") }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: info.name,
          description: info.description,
          url: `${SITE_URL}${studioPath(studio)}`,
        }}
      />
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:text-zinc-900 dark:hover:text-zinc-100">Home</Link>
        <ChevronRight className="size-3.5" />
        <Link href="/studios" className="hover:text-zinc-900 dark:hover:text-zinc-100">Studios</Link>
        <ChevronRight className="size-3.5" />
        <span className="text-zinc-700 dark:text-zinc-300">{info.name}</span>
      </nav>
      <header className="mb-8 flex items-start gap-4">
        <span className={cn("flex size-14 shrink-0 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-900", ACCENT_TEXT[info.accent])}>
          <ToolIcon name={info.icon} className="size-7" />
        </span>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">{info.searchTitle ?? info.name}</h1>
          <p className="mt-2 max-w-2xl leading-relaxed text-zinc-600 dark:text-zinc-400">{info.description}</p>
          <p className="mt-2 text-sm text-zinc-500">{tools.length} {tools.length === 1 ? "tool" : "tools"} available · free</p>
        </div>
      </header>
      {tools.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500 dark:border-zinc-700">
          No tools are currently available in this category. <Link href="/studios" className="underline">Browse all available tools</Link>.
        </p>
      ) : (
        <StudioBrowser studio={studio} tools={tools} />
      )}
    </div>
  );
}
