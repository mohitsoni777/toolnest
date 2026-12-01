import type { Metadata } from "next";
import { availableStudios } from "@/lib/catalog";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { JsonLd } from "@/components/site/json-ld";
import Link from "next/link";
import { ArrowRight, Lock, WifiOff, Zap } from "lucide-react";
import { ALL_TOOLS, TOOLS_BY_STUDIO } from "@/features/catalog.generated";
import { ACCENT_TEXT } from "@/lib/studios";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { ToolIcon } from "@/components/site/tool-icon";
import { HeroSearchButton, RecentAndFavorites } from "@/components/site/home-widgets";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const POPULAR_FROM = ["pdf", "image", "finance", "text", "developer", "converter", "calculator", "health", "seo"];

export default function Home() {
  const total = ALL_TOOLS.length;
  const popular = POPULAR_FROM.flatMap((s) => (TOOLS_BY_STUDIO[s] ?? []).filter((t) => t.priority === "P0").slice(0, 2)).slice(0, 18);

  return (
    <div className="flex flex-col gap-16 pb-20 sm:gap-24">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL + "/" }} />
      <section className="mx-auto w-full max-w-4xl px-4 pt-14 text-center sm:px-6 sm:pt-24">
        <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Free online tools · no signup
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 sm:text-6xl dark:text-white">
          {total > 0 ? `${formatNumber(total, { decimals: 0 })} tools.` : "Every tool you need."}
          <br />
          <span className="text-zinc-500 dark:text-zinc-400">Right in your browser.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
          PDF, image, text, developer, finance and everyday tools in {availableStudios.length} studios. Open a tool, get it done, leave — nothing to install.
        </p>
        <div className="mx-auto mt-8 max-w-xl">
          <HeroSearchButton />
        </div>
      </section>

      <RecentAndFavorites />

      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">Studios</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Tools grouped by what you&apos;re working on.</p>
          </div>
          <Link href="/studios" className="flex items-center gap-1 text-sm font-medium text-zinc-700 hover:underline dark:text-zinc-300">
            All studios <ArrowRight className="size-4" />
          </Link>
        </div>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {availableStudios.map((s) => {
            const count = TOOLS_BY_STUDIO[s.slug]?.length ?? 0;
            return (
              <li key={s.slug}>
                <Link
                  href={`/${s.slug}`}
                  className="flex h-full items-start gap-3 rounded-2xl border border-zinc-200 p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-900", ACCENT_TEXT[s.accent])}>
                    <ToolIcon name={s.icon} className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium text-zinc-900 dark:text-zinc-100">{s.name}</span>
                    <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{s.description}</span>
                    {count > 0 && <span className="mt-1.5 block text-xs font-medium text-zinc-400">{count} tools</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {popular.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">Popular tools</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((t) => {
              const s = availableStudios.find((x) => x.slug === t.studio)!;
              return (
                <li key={`${t.studio}/${t.slug}`}>
                  <Link
                    href={`/${t.studio}/${t.slug}`}
                    className="flex h-full items-start gap-3 rounded-xl border border-zinc-200 p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
                  >
                    <ToolIcon name={t.icon} fallback={s.icon} className={cn("mt-0.5 size-4 shrink-0", ACCENT_TEXT[s.accent])} />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-100">{t.name}</span>
                      <span className="line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">{t.description}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
        {[
          { icon: Lock, title: "Private by design", body: "Most tools process files on your device. Each tool explains when it uses an external service." },
          { icon: Zap, title: "Instant", body: "No accounts, no queues, no watermarks. Open a tool and get your result in seconds." },
          { icon: WifiOff, title: "Works like an app", body: "Most tools keep working even on a slow connection once the page has loaded." },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
            <Icon className="mb-3 size-5 text-zinc-400" />
            <h3 className="font-medium text-zinc-900 dark:text-zinc-100">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
