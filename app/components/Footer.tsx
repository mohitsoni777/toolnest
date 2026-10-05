import Link from "next/link";
import { Wrench, Shield, Zap, Lock, Heart } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 transition-colors mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 mb-8">
          
          {/* Brand Col */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-zinc-900">
                <Wrench className="w-4 h-4" />
              </div>
              <span className="font-bold text-lg text-zinc-900 dark:text-zinc-50">ToolNest</span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-sm leading-relaxed">
              The world&apos;s privacy-first browser productivity platform. All tools run 100% locally in your browser. No files are uploaded to any server.
            </p>
            <div className="flex items-center gap-3 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              100% Client-Side • Privacy First
            </div>
          </div>

          {/* Studios Col */}
          <div>
            <h4 className="font-semibold text-xs text-zinc-400 uppercase tracking-wider mb-3">Studios</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/studios/developer-studio" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  Developer Studio
                </Link>
              </li>
              <li>
                <Link href="/studios/text-studio" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  Text & Writing Studio
                </Link>
              </li>
              <li>
                <Link href="/studios/color-css-studio" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  Color & CSS Studio
                </Link>
              </li>
              <li>
                <Link href="/studios/converter-studio" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  Converter Studio
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Tools Col */}
          <div>
            <h4 className="font-semibold text-xs text-zinc-400 uppercase tracking-wider mb-3">Popular Tools</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/tools/json-formatter" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  JSON Formatter
                </Link>
              </li>
              <li>
                <Link href="/tools/base64-encoder" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  Base64 Encoder
                </Link>
              </li>
              <li>
                <Link href="/tools/hash-generator" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  Hash Generator
                </Link>
              </li>
              <li>
                <Link href="/tools/uuid-generator" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  UUID Generator
                </Link>
              </li>
            </ul>
          </div>

          {/* Platform Info Col */}
          <div>
            <h4 className="font-semibold text-xs text-zinc-400 uppercase tracking-wider mb-3">Platform</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/about" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  About ToolNest
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <a href="https://github.com" target="_blank" rel="noreferrer" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                  GitHub Repository
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="pt-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <div>
            © {new Date().getFullYear()} ToolNest Platform. All processing happens in your browser.
          </div>
          <div className="flex items-center gap-1">
            Built with speed & privacy
          </div>
        </div>

      </div>
    </footer>
  );
}
