"use client";

import { useState } from "react";
import { FileText, Type, Edit3, Globe, Copy, Check, Sparkles } from "lucide-react";

interface TextStudioProps {
  toolId?: string;
}

export default function TextStudio({ toolId = "word-counter" }: TextStudioProps) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 1. Word Counter State
  const [wordText, setWordText] = useState(
    "ToolNest is a browser-first productivity platform built for developers, writers, and designers. Everything runs locally in your browser with privacy by default."
  );

  const words = wordText.trim() ? wordText.trim().split(/\s+/).length : 0;
  const chars = wordText.length;
  const charsNoSpaces = wordText.replace(/\s+/g, "").length;
  const sentences = wordText.trim() ? wordText.split(/[.!?]+/).filter(Boolean).length : 0;
  const paragraphs = wordText.trim() ? wordText.split(/\n+/).filter(Boolean).length : 0;
  const readingTime = Math.ceil(words / 200);

  // 2. Case Converter State
  const [caseInput, setCaseInput] = useState("toolnest browser productivity tools");

  const toUppercase = () => caseInput.toUpperCase();
  const toLowercase = () => caseInput.toLowerCase();
  const toTitleCase = () =>
    caseInput.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
  const toCamelCase = () =>
    caseInput
      .toLowerCase()
      .replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase());
  const toKebabCase = () =>
    caseInput
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-");
  const toSnakeCase = () =>
    caseInput
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "_");

  // 3. Markdown Editor State
  const [mdContent, setMdContent] = useState(
    "# ToolNest Markdown Live Editor\n\nWrite your document with **bold text**, *italics*, and lists:\n\n- Privacy first\n- No backend\n- Super fast\n\n```js\nconsole.log('Hello ToolNest!');\n```"
  );

  // 4. Slug Generator State
  const [slugTitle, setSlugTitle] = useState("How to Build Privacy First Web Applications in 2026!");
  const generatedSlug = slugTitle
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-");

  return (
    <div className="space-y-6">

      {/* WORD COUNTER */}
      {toolId === "word-counter" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-500" />
              Word & Character Counter
            </h3>
          </div>

          {/* Metrics Header Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
            <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Words</span>
              <span className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100">{words}</span>
            </div>
            <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Characters</span>
              <span className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100">{chars}</span>
            </div>
            <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">No Spaces</span>
              <span className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100">{charsNoSpaces}</span>
            </div>
            <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Sentences</span>
              <span className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100">{sentences}</span>
            </div>
            <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Read Time</span>
              <span className="text-xl font-extrabold text-emerald-500">~{readingTime} min</span>
            </div>
          </div>

          <textarea
            value={wordText}
            onChange={(e) => setWordText(e.target.value)}
            rows={10}
            placeholder="Type or paste your text here to count words live..."
            className="w-full p-4 font-sans text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
          />
        </div>
      )}

      {/* CASE CONVERTER */}
      {toolId === "case-converter" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Type className="w-5 h-5 text-indigo-500" />
              Multi-Case Text Converter
            </h3>
          </div>

          <textarea
            value={caseInput}
            onChange={(e) => setCaseInput(e.target.value)}
            rows={4}
            className="w-full p-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { label: "UPPERCASE", val: toUppercase() },
              { label: "lowercase", val: toLowercase() },
              { label: "Title Case", val: toTitleCase() },
              { label: "camelCase", val: toCamelCase() },
              { label: "kebab-case", val: toKebabCase() },
              { label: "snake_case", val: toSnakeCase() },
            ].map((item) => (
              <div key={item.label} className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{item.label}</span>
                  <button onClick={() => copyToClipboard(item.val)} className="text-xs text-indigo-500 hover:underline">
                    Copy
                  </button>
                </div>
                <div className="font-mono text-xs text-zinc-800 dark:text-zinc-200 truncate">{item.val}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MARKDOWN EDITOR */}
      {toolId === "markdown-editor" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-blue-500" />
              Markdown Live Editor & Preview
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Markdown Source</label>
              <textarea
                value={mdContent}
                onChange={(e) => setMdContent(e.target.value)}
                rows={12}
                className="w-full p-3 font-mono text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Live Rendered View</label>
              <div className="w-full p-4 font-sans text-xs sm:text-sm bg-zinc-900 text-zinc-100 border border-zinc-800 rounded-xl min-h-[260px] whitespace-pre-wrap">
                {mdContent}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SLUG GENERATOR */}
      {toolId === "slug-generator" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Globe className="w-5 h-5 text-teal-500" />
              SEO URL Slug Generator
            </h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 mb-1">Article / Page Title</label>
            <input
              type="text"
              value={slugTitle}
              onChange={(e) => setSlugTitle(e.target.value)}
              className="w-full p-3 text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
            />
          </div>

          <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider block">Clean URL Slug</span>
              <span className="font-mono text-sm text-teal-200 break-all">{generatedSlug}</span>
            </div>
            <button
              onClick={() => copyToClipboard(generatedSlug)}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Slug
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
