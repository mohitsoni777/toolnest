"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Eraser, FileUp, Redo2, Sparkles, Undo2 } from "lucide-react";
import { Alert, Button, Card, CopyButton, DownloadButton, Input, Switch, Textarea } from "@/components/ui";
import { Field } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { formatNumber } from "@/lib/format";
import { buildRegex, findMatches, replaceAllMatches, replaceMatch, MATCH_LIMIT, type ReplaceOptions } from "./logic";

interface Settings {
  find: string;
  replace: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
  preserveCase: boolean;
}

const DEFAULTS: Settings = { find: "", replace: "", caseSensitive: false, wholeWord: false, regex: false, preserveCase: false };
const SAMPLE = "The color of the sky changes. Colors fade, and COLOR returns at dawn.\nContact: ada@example.com or grace@example.org.";
const HIGHLIGHT_LIMIT = 1000;

export default function FindAndReplace() {
  const [text, setSavedText] = useLocalStorageState<string>("text:find-and-replace:input", "");
  const [saved, setSaved] = useLocalStorageState<Settings>("text:find-and-replace:opts", DEFAULTS);
  const s: Settings = { ...DEFAULTS, ...saved };
  const setOpt = <K extends keyof Settings>(k: K, v: Settings[K]) => setSaved((p) => ({ ...DEFAULTS, ...p, [k]: v }));

  const [past, setPast] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const lastEdit = useRef(0);
  const previewRef = useRef<HTMLDivElement>(null);

  const { re, error } = buildRegex({ find: s.find, caseSensitive: s.caseSensitive, wholeWord: s.wholeWord, regex: s.regex });
  const matches = findMatches(text, re);
  const total = matches.length;
  const cur = total ? Math.min(current, total - 1) : 0;
  const rep: ReplaceOptions = { replacement: s.replace, regex: s.regex, preserveCase: s.preserveCase && !s.caseSensitive };

  useEffect(() => {
    const box = previewRef.current;
    const el = box?.querySelector<HTMLElement>('[data-current="true"]');
    if (box && el) box.scrollTop = Math.max(0, el.offsetTop - box.clientHeight / 2);
  }, [cur, total, s.find]);

  const commit = (next: string) => {
    setPast((p) => [...p.slice(-99), text]);
    setFuture([]);
    setSavedText(next);
  };
  const edit = (next: string) => {
    const now = Date.now();
    if (now - lastEdit.current > 800) setPast((p) => [...p.slice(-99), text]);
    lastEdit.current = now;
    setFuture([]);
    setMessage(null);
    setSavedText(next);
  };
  const undo = () => {
    if (!past.length) return;
    setFuture((f) => [text, ...f]);
    setSavedText(past[past.length - 1]);
    setPast((p) => p.slice(0, -1));
    lastEdit.current = 0;
    setMessage(null);
  };
  const redo = () => {
    if (!future.length) return;
    setPast((p) => [...p, text]);
    setSavedText(future[0]);
    setFuture((f) => f.slice(1));
    lastEdit.current = 0;
    setMessage(null);
  };
  const step = (d: number) => total && setCurrent((cur + d + total) % total);
  const replaceOne = () => {
    if (!total) return;
    const r = replaceMatch(text, matches[cur], rep);
    const next = findMatches(r.text, re);
    const idx = next.findIndex((m) => (m.index ?? 0) >= r.end);
    commit(r.text);
    setCurrent(idx === -1 ? 0 : idx);
    setMessage(`Replaced 1 match. ${next.length} left.`);
  };
  const replaceAll = () => {
    if (!total) return;
    const r = replaceAllMatches(text, matches, rep);
    commit(r.text);
    setCurrent(0);
    setMessage(`Replaced ${formatNumber(r.count, { decimals: 0 })} ${r.count === 1 ? "match" : "matches"}.`);
  };

  const preview: ReactNode[] = [];
  let pos = 0;
  matches.slice(0, HIGHLIGHT_LIMIT).forEach((m, i) => {
    const start = m.index ?? 0;
    if (start > pos) preview.push(text.slice(pos, start));
    if (m[0].length > 0) {
      preview.push(
        <mark key={i} data-current={i === cur ? "true" : undefined} className={i === cur ? "rounded bg-orange-400 px-0.5 text-zinc-900 dark:bg-orange-500" : "rounded bg-yellow-200 px-0.5 text-zinc-900 dark:bg-yellow-500/40 dark:text-zinc-50"}>
          {m[0]}
        </mark>,
      );
    }
    pos = start + m[0].length;
  });
  if (pos < text.length) preview.push(text.slice(pos));

  const status = error ? "" : !s.find ? "Type something to find." : total === 0 ? "No matches." : `Match ${formatNumber(cur + 1, { decimals: 0 })} of ${formatNumber(total, { decimals: 0 })}${total >= MATCH_LIMIT ? "+" : ""}`;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Find" htmlFor="far-find">
            <Input
              id="far-find"
              value={s.find}
              placeholder={s.regex ? "Regular expression, e.g. \\d+" : "Text to find"}
              onChange={(e) => { setOpt("find", e.target.value); setCurrent(0); setMessage(null); }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); step(e.shiftKey ? -1 : 1); } }}
            />
          </Field>
          <Field label="Replace with" htmlFor="far-replace" hint={s.regex ? "Use $1, $&, $<name>, \\n and \\t." : undefined}>
            <Input id="far-replace" value={s.replace} placeholder="Replacement (can be empty)" onChange={(e) => setOpt("replace", e.target.value)} />
          </Field>
          <Switch checked={s.caseSensitive} onChange={(v) => setOpt("caseSensitive", v)} label="Case sensitive" />
          <Switch checked={s.wholeWord} onChange={(v) => setOpt("wholeWord", v)} label="Whole word" />
          <Switch checked={s.regex} onChange={(v) => setOpt("regex", v)} label="Regex mode" description="JavaScript regular expressions" />
          <Switch checked={s.preserveCase && !s.caseSensitive} disabled={s.caseSensitive} onChange={(v) => setOpt("preserveCase", v)} label="Preserve case" description="COLOR → COLOUR, Color → Colour" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" icon={<ArrowUp />} disabled={!total} onClick={() => step(-1)}>Previous</Button>
          <Button size="sm" variant="outline" icon={<ArrowDown />} disabled={!total} onClick={() => step(1)}>Next</Button>
          <Button size="sm" disabled={!total} onClick={replaceOne}>Replace</Button>
          <Button size="sm" disabled={!total} onClick={replaceAll}>Replace all</Button>
          <span className="ml-1 text-xs tabular-nums text-zinc-500 dark:text-zinc-400" aria-live="polite">{status}</span>
        </div>
      </Card>

      {error && <Alert tone="error">{error}</Alert>}
      {message && !error && <Alert tone="success">{message}</Alert>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Text</span>
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="ghost" icon={<Undo2 />} disabled={!past.length} onClick={undo}>Undo</Button>
              <Button size="sm" variant="ghost" icon={<Redo2 />} disabled={!future.length} onClick={redo}>Redo</Button>
              <Button size="sm" variant="ghost" icon={<Sparkles />} onClick={() => edit(SAMPLE)}>Sample</Button>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70">
                <FileUp className="size-3.5" />
                Upload
                <input
                  type="file"
                  accept=".txt,.md,.csv,.tsv,.json,.xml,.html,.htm,.css,.js,.ts,.log,.yml,.yaml,.ini,.sql,text/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    if (file.size > 20 * 1024 * 1024) {
                      setUploadError("That file is larger than 20 MB. Paste a smaller part instead.");
                      return;
                    }
                    setUploadError(null);
                    commit(await file.text());
                  }}
                />
              </label>
              <Button size="sm" variant="ghost" icon={<Eraser />} disabled={!text} onClick={() => { commit(""); setMessage(null); }}>Clear</Button>
            </div>
          </div>
          <Textarea
            aria-label="Text to search"
            rows={14}
            value={text}
            placeholder="Paste or type your text here…"
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(e) => {
              const mod = e.ctrlKey || e.metaKey;
              if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
              else if (mod && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
            }}
          />
          {uploadError && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{uploadError}</p>}
          <div className="flex flex-wrap gap-1.5">
            <CopyButton text={text} disabled={!text} />
            <DownloadButton filename="replaced.txt" text={text} disabled={!text} />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Highlighted matches</span>
          <div
            ref={previewRef}
            aria-label="Text with matches highlighted"
            className="relative h-[21rem] overflow-auto whitespace-pre-wrap break-words rounded-[10px] border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm leading-relaxed text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-100"
          >
            {text ? preview : <span className="text-zinc-400">Matches will be highlighted here.</span>}
          </div>
          {total > HIGHLIGHT_LIMIT && <p className="text-xs text-zinc-500 dark:text-zinc-400">Highlighting the first {formatNumber(HIGHLIGHT_LIMIT, { decimals: 0 })} matches. Counts and replacements cover all of them.</p>}
        </div>
      </div>
    </div>
  );
}
