"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  Wrench, 
  Search, 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  Layers, 
  Code2, 
  FileText, 
  Palette, 
  Calculator, 
  ArrowRight, 
  CheckCircle2, 
  Lock, 
  Cpu
} from "lucide-react";
import { STUDIOS, ALL_TOOLS } from "@/lib/toolsData";
import { CATEGORIES } from "@/lib/categories";
import SearchModal from "./components/SearchModal";

export default function Home() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <div className="space-y-16 sm:space-y-24 pb-16">
      
      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-12 sm:pt-20 pb-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        
        {/* Decorative subtle background gradient blur */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-500/10 dark:bg-blue-600/10 blur-3xl rounded-full pointer-events-none -z-10" />

        {/* Status Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-6 shadow-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Privacy First • 100% Client-Side • No Signup</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-zinc-900 dark:text-white tracking-tight max-w-4xl mx-auto leading-[1.1] mb-6">
          Everything you need. <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 bg-clip-text text-transparent">
            Right in your browser.
          </span>
        </h1>

        <p className="text-base sm:text-xl text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto font-normal leading-relaxed mb-8">
          The ultimate productivity platform for developers, designers, and creators. Instant utilities with zero data leaving your machine.
        </p>

        {/* Hero Quick Search Bar Button */}
        <div className="max-w-xl mx-auto mb-10">
          <button
            onClick={() => setIsSearchOpen(true)}
            className="w-full flex items-center gap-3 px-5 py-4 text-sm sm:text-base text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-900 hover:border-blue-500 dark:hover:border-blue-500 border border-zinc-300 dark:border-zinc-800 rounded-2xl shadow-xl transition-all group"
          >
            <Search className="w-5 h-5 text-blue-500 group-hover:scale-110 transition-transform" />
            <span className="flex-1 text-left font-normal">Search JSON, Base64, Hashes, Color Pickers...</span>
            <kbd className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Quick Category Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-3xl mx-auto">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="px-3.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED STUDIOS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
              Productivity Studios
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Integrated multi-tool workspaces built for deep workflows.
            </p>
          </div>
          <Link
            href="/studios/developer-studio"
            className="text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            Explore All Studios <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {STUDIOS.map((studio) => (
            <Link
              key={studio.id}
              href={`/studios/${studio.slug}`}
              className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl hover:border-zinc-400 dark:hover:border-zinc-600 transition-all hover:shadow-xl group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <Layers className="w-6 h-6" />
                  </div>
                  {studio.badge && (
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-md border border-blue-200 dark:border-blue-800">
                      {studio.badge}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white group-hover:text-blue-500 transition-colors mb-2">
                  {studio.name}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed mb-6">
                  {studio.description}
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                <span>{studio.tools.length} Tools Included</span>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* POPULAR BROWSER UTILITIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
            Popular Browser Utilities
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Single-purpose browser tools for instant single-click tasks.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ALL_TOOLS.filter((t) => t.popular).map((tool) => (
            <Link
              key={tool.id}
              href={`/tools/${tool.slug}`}
              className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl hover:border-blue-500/50 dark:hover:border-blue-500/50 transition-all group"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                  {tool.category}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-1 transition-transform" />
              </div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-blue-500 transition-colors mb-1">
                {tool.name}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                {tool.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* PRIVACY & PLATFORM GUARANTEE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 text-white rounded-3xl p-8 sm:p-12 border border-zinc-800 shadow-2xl relative overflow-hidden">
          
          <div className="max-w-3xl relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-emerald-950/80 border border-emerald-800 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" /> 100% Privacy Guarantee
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Your data never leaves your computer.
            </h2>

            <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
              Unlike traditional online utilities that upload your files and data to remote servers, ToolNest processes everything inside your browser using HTML5, WebAssembly, and local JavaScript APIs.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
              <div className="flex items-center gap-3">
                <Lock className="w-5 h-5 text-emerald-400 shrink-0" />
                <span className="text-xs sm:text-sm text-zinc-300 font-medium">Zero Server Uploads</span>
              </div>
              <div className="flex items-center gap-3">
                <Zap className="w-5 h-5 text-blue-400 shrink-0" />
                <span className="text-xs sm:text-sm text-zinc-300 font-medium">Instant Processing</span>
              </div>
              <div className="flex items-center gap-3">
                <Cpu className="w-5 h-5 text-purple-400 shrink-0" />
                <span className="text-xs sm:text-sm text-zinc-300 font-medium">Offline Capable</span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Search Modal */}
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </div>
  );
}
