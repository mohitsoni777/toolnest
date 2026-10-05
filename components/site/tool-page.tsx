import type { ComponentType } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, HelpCircle, ListOrdered, Lock, Globe, Lightbulb } from "lucide-react";
import type { ToolMeta } from "@/types/tool";
import { ACCENT_TEXT, getStudio } from "@/lib/studios";
import { SITE_NAME, SITE_URL, studioPath, toolPath } from "@/lib/site";
import { cn } from "@/lib/cn";
import { ToolIcon } from "./tool-icon";
import { ToolFrame } from "./tool-frame";
import { JsonLd } from "./json-ld";

export function toolStaticParams(metas: ToolMeta[]) {
  return metas.map((m) => ({ tool: m.slug }));
}

export function toolTitle(meta: ToolMeta): string {
  return meta.title ?? `${meta.name} – Free Online Tool`;
}

export function toolMetadata(studio: string, metas: ToolMeta[], slug: string): Metadata {
  const meta = metas.find((m) => m.slug === slug);
  if (!meta) return {};
  const title = toolTitle(meta);
  const url = toolPath(studio, slug);
  return {
    title,
    description: meta.description,
    keywords: meta.keywords,
    alternates: { canonical: url },
    openGraph: { title, description: meta.description, url, siteName: SITE_NAME, type: "website" },
    twitter: { card: "summary", title, description: meta.description },
  };
}

function pickRelated(meta: ToolMeta, metas: ToolMeta[], n: number): ToolMeta[] {
  const others = metas.filter((m) => m.slug !== meta.slug);
  const same = others.filter((m) => m.category === meta.category);
  const rest = others.filter((m) => m.category !== meta.category && m.priority === "P0");
  return [...same, ...rest].slice(0, n);
}

export interface ToolPageProps {
  studio: string;
  metas: ToolMeta[];
  slug: string;
  Host: ComponentType<{ slug: string }>;
}

export function ToolPage({ studio, metas, slug, Host }: ToolPageProps) {
  const meta = metas.find((m) => m.slug === slug);
  const info = getStudio(studio);
  if (!meta || !info) notFound();
  const related = pickRelated(meta, metas, 6);
  const url = `${SITE_URL}${toolPath(studio, slug)}`;

  const ld: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: meta.name,
      description: meta.description,
      url,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: info.name, item: `${SITE_URL}${studioPath(studio)}` },
        { "@type": "ListItem", position: 3, name: meta.name, item: url },
      ],
    },
  ];
  if (meta.faq.length) {
    ld.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: meta.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <JsonLd data={ld} />
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:text-zinc-900 dark:hover:text-zinc-100">Home</Link>
        <ChevronRight className="size-3.5" />
        <Link href={studioPath(studio)} className="hover:text-zinc-900 dark:hover:text-zinc-100">{info.name}</Link>
        <ChevronRight className="size-3.5" />
        <span className="truncate text-zinc-700 dark:text-zinc-300">{meta.name}</span>
      </nav>

      <header className="mb-6 flex items-start gap-4">
        <span className={cn("hidden size-12 shrink-0 items-center justify-center rounded-xl bg-zinc-100 sm:flex dark:bg-zinc-900", ACCENT_TEXT[info.accent])}>
          <ToolIcon name={meta.icon} fallback={info.icon} className="size-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">{meta.name}</h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">{meta.description}</p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {meta.privacy === "local" ? <Lock className="size-3.5" /> : <Globe className="size-3.5" />}
            {meta.privacy === "local" ? "Runs in your browser · nothing is uploaded · free" : meta.networkNote ?? "Uses a free public service"}
          </p>
        </div>
      </header>

      <ToolFrame tool={{ studio, slug, name: meta.name }}>
        <Host slug={slug} />
      </ToolFrame>

      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <article className="flex flex-col gap-10">
          <section>
            <h2 className="mb-3 text-lg font-semibold text-zinc-900 dark:text-zinc-100">About this {meta.name.toLowerCase().includes("calculator") ? "calculator" : "tool"}</h2>
            <p className="leading-relaxed text-zinc-700 dark:text-zinc-300">{meta.intro}</p>
          </section>

          {meta.howTo.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                <ListOrdered className="size-5 text-zinc-400" /> How to use {meta.name}
              </h2>
              <ol className="list-decimal space-y-2 pl-5 leading-relaxed text-zinc-700 marker:text-zinc-400 dark:text-zinc-300">
                {meta.howTo.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </section>
          )}

          {meta.examples && meta.examples.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                <Lightbulb className="size-5 text-zinc-400" /> Examples
              </h2>
              <div className="flex flex-col gap-3">
                {meta.examples.map((e, i) => (
                  <div key={i} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">{e.title}</p>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{e.body}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {meta.faq.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                <HelpCircle className="size-5 text-zinc-400" /> Frequently asked questions
              </h2>
              <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                {meta.faq.map((f, i) => (
                  <details key={i} className="group px-4 py-3" open={i === 0}>
                    <summary className="cursor-pointer list-none font-medium text-zinc-900 marker:hidden dark:text-zinc-100">
                      <span className="flex items-center justify-between gap-3">
                        {f.q}
                        <ChevronRight className="size-4 shrink-0 text-zinc-400 transition-transform group-open:rotate-90" />
                      </span>
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
        </article>

        <aside className="flex flex-col gap-4">
          {related.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">Related tools</h2>
              <ul className="flex flex-col gap-2">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link
                      href={toolPath(studio, r.slug)}
                      className="flex items-start gap-3 rounded-xl border border-zinc-200 p-3 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
                    >
                      <ToolIcon name={r.icon} fallback={info.icon} className={cn("mt-0.5 size-4 shrink-0", ACCENT_TEXT[info.accent])} />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-100">{r.name}</span>
                        <span className="line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">{r.description}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Link href={studioPath(studio)} className="text-sm font-medium text-zinc-700 underline-offset-4 hover:underline dark:text-zinc-300">
            All {metas.length} tools in {info.name} →
          </Link>
        </aside>
      </div>
    </div>
  );
}
