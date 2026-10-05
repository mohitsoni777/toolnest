import Link from "next/link";
import { Lock, Wrench } from "lucide-react";
import { STUDIOS } from "@/lib/studios";

const FEATURED = ["pdf", "image", "text", "developer", "finance", "calculator", "converter", "seo"];

export default function Footer() {
  const featured = FEATURED.map((s) => STUDIOS.find((x) => x.slug === s)).filter((s) => s !== undefined);
  return (
    <footer className="mt-auto border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-900">
                <Wrench className="size-4" />
              </span>
              <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">ToolNest</span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              Thousands of free tools that run in your browser. Your files and data stay on your device.
            </p>
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Lock className="size-3.5" /> Privacy first · no signup · no uploads
            </p>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">Popular studios</h4>
            <ul className="space-y-2 text-sm">
              {featured.map((s) => (
                <li key={s.slug}>
                  <Link href={`/${s.slug}`} className="text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">ToolNest</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/studios" className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">All studios</Link></li>
              <li><Link href="/about" className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">About</Link></li>
              <li><Link href="/privacy" className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">Privacy</Link></li>
            </ul>
          </div>
        </div>
        <p className="mt-10 border-t border-zinc-200 pt-6 text-xs text-zinc-500 dark:border-zinc-800">
          © {new Date().getFullYear()} ToolNest. Results are for information only; check important numbers with a professional.
        </p>
      </div>
    </footer>
  );
}
