"use client";

import Link from "next/link";
import { ArrowLeft, Sparkles, HelpCircle, Layers } from "lucide-react";
import { Tool } from "@/lib/toolsData";

interface ToolLayoutProps {
  tool: Tool;
  children: React.ReactNode;
  relatedTools?: Tool[];
}

export default function ToolLayout({ tool, children, relatedTools = [] }: ToolLayoutProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      
      {/* Back Navigation */}
      <div className="mb-6">
        <Link
          href={`/studios/${tool.studioId}`}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Studio Workspace
        </Link>
      </div>

      {/* Tool Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 rounded-md border border-zinc-200 dark:border-zinc-700">
            {tool.category}
          </span>
          <span className="text-xs text-zinc-400">•</span>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            100% Client-Side
          </span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight mb-2">
          {tool.name}
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-3xl leading-relaxed">
          {tool.description}
        </p>
      </div>

      {/* Interactive Tool Workspace */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 shadow-xs mb-12">
        {children}
      </div>

      {/* FAQ & How-to section if present */}
      {tool.faq && tool.faq.length > 0 && (
        <div className="mb-12 border-t border-zinc-200 dark:border-zinc-800 pt-8">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-500" />
            Frequently Asked Questions
          </h2>
          <div className="space-y-4 max-w-3xl">
            {tool.faq.map((item, idx) => (
              <div key={idx} className="bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 rounded-xl p-4">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  {item.question}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Related Tools */}
      {relatedTools.length > 0 && (
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-8">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-500" />
            Related Browser Utilities
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {relatedTools.map((rel) => (
              <Link
                key={rel.id}
                href={`/tools/${rel.slug}`}
                className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:border-zinc-300 dark:hover:border-zinc-700 transition-all group"
              >
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-500 transition-colors mb-1">
                  {rel.name}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                  {rel.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
