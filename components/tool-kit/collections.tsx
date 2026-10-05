"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, Plus, Printer, RotateCcw, Shuffle, Trash2, X } from "lucide-react";
import { Alert, Button, Card, CopyButton, Input, Progress, Select, SimpleTable, Textarea } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { escapeHtml, printHtml } from "@/lib/doc-export";
import { shuffle } from "@/lib/random";
import { cn } from "@/lib/cn";

/* ───────────────────────── Checklist ───────────────────────── */

export interface ChecklistToolProps {
  storageKey: string;
  groups: { title: string; items: string[] }[];
  /** Let people add their own items (default true). */
  allowCustom?: boolean;
  title?: string;
}

export function ChecklistTool({ storageKey, groups, allowCustom = true, title = "Checklist" }: ChecklistToolProps) {
  const [checked, setChecked] = useLocalStorageState<Record<string, boolean>>(`check:${storageKey}:done`, {});
  const [custom, setCustom] = useLocalStorageState<Record<string, string[]>>(`check:${storageKey}:custom`, {});
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const all = groups.map((g) => ({ title: g.title, items: [...g.items, ...(custom[g.title] ?? [])] }));
  const total = all.reduce((s, g) => s + g.items.length, 0);
  const done = all.reduce((s, g) => s + g.items.filter((it) => checked[`${g.title}::${it}`]).length, 0);

  const asText = () =>
    all.map((g) => `${g.title}\n${g.items.map((it) => `${checked[`${g.title}::${it}`] ? "[x]" : "[ ]"} ${it}`).join("\n")}`).join("\n\n");

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3">
        <Progress value={total ? (done / total) * 100 : 0} label={`${done} of ${total} done`} />
        <div className="flex flex-wrap gap-2">
          <CopyButton text={asText} label="Copy list" />
          <Button size="sm" variant="outline" icon={<Printer />} onClick={() => printHtml(title, `<h1>${escapeHtml(title)}</h1>${all.map((g) => `<h2>${escapeHtml(g.title)}</h2><ul>${g.items.map((it) => `<li>${checked[`${g.title}::${it}`] ? "☑" : "☐"} ${escapeHtml(it)}</li>`).join("")}</ul>`).join("")}`)}>
            Print
          </Button>
          <Button size="sm" variant="ghost" icon={<RotateCcw />} onClick={() => setChecked({})}>
            Uncheck all
          </Button>
        </div>
      </Card>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {all.map((g) => {
          const gDone = g.items.filter((it) => checked[`${g.title}::${it}`]).length;
          return (
            <Card key={g.title}>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{g.title}</h3>
                <span className="text-xs tabular-nums text-zinc-500">{gDone}/{g.items.length}</span>
              </div>
              <ul className="flex flex-col gap-1">
                {g.items.map((it) => {
                  const key = `${g.title}::${it}`;
                  const isCustom = (custom[g.title] ?? []).includes(it);
                  return (
                    <li key={key} className="flex items-center gap-2">
                      <label className="flex flex-1 cursor-pointer items-start gap-2 rounded-lg px-1.5 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                        <input type="checkbox" checked={Boolean(checked[key])} onChange={(e) => setChecked((c) => ({ ...c, [key]: e.target.checked }))} className="mt-0.5 size-4 accent-zinc-900 dark:accent-white" />
                        <span className={cn("text-sm", checked[key] ? "text-zinc-400 line-through" : "text-zinc-800 dark:text-zinc-200")}>{it}</span>
                      </label>
                      {isCustom && (
                        <Button size="sm" variant="ghost" aria-label={`Remove ${it}`} icon={<X />} onClick={() => setCustom((c) => ({ ...c, [g.title]: (c[g.title] ?? []).filter((x) => x !== it) }))} />
                      )}
                    </li>
                  );
                })}
              </ul>
              {allowCustom && (
                <form
                  className="mt-2 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = (drafts[g.title] ?? "").trim();
                    if (!text || g.items.includes(text)) return;
                    setCustom((c) => ({ ...c, [g.title]: [...(c[g.title] ?? []), text] }));
                    setDrafts((d) => ({ ...d, [g.title]: "" }));
                  }}
                >
                  <Input aria-label={`Add item to ${g.title}`} placeholder="Add your own item" value={drafts[g.title] ?? ""} onChange={(e) => setDrafts((d) => ({ ...d, [g.title]: e.target.value }))} className="h-9" />
                  <Button type="submit" size="sm" variant="outline" icon={<Plus />} className="h-9">Add</Button>
                </form>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── Reference table ───────────────────────── */

export interface ReferenceColumn<T> {
  key: keyof T & string;
  label: string;
  align?: "left" | "right" | "center";
  render?: (row: T) => ReactNode;
}

export interface ReferenceToolProps<T extends Record<string, unknown>> {
  data: readonly T[];
  columns: ReferenceColumn<T>[];
  searchKeys: (keyof T & string)[];
  /** Dropdown filter on one column. */
  filterKey?: keyof T & string;
  filterLabel?: string;
  placeholder?: string;
  maxHeight?: number;
}

export function ReferenceTool<T extends Record<string, unknown>>({
  data,
  columns,
  searchKeys,
  filterKey,
  filterLabel = "Filter",
  placeholder = "Search…",
  maxHeight = 560,
}: ReferenceToolProps<T>) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("__all");
  const filterOptions = useMemo(
    () => (filterKey ? Array.from(new Set(data.map((d) => String(d[filterKey])))).sort() : []),
    [data, filterKey],
  );
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return data.filter(
      (d) =>
        (!filterKey || filter === "__all" || String(d[filterKey]) === filter) &&
        (!needle || searchKeys.some((k) => String(d[k] ?? "").toLowerCase().includes(needle))),
    );
  }, [data, q, filter, filterKey, searchKeys]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input aria-label="Search" placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} className="sm:flex-1" />
        {filterKey && (
          <Select
            aria-label={filterLabel}
            className="sm:w-56"
            value={filter}
            onChange={setFilter}
            options={[{ value: "__all", label: `All (${filterLabel})` }, ...filterOptions.map((o) => ({ value: o, label: o }))]}
          />
        )}
      </div>
      <p className="text-xs text-zinc-500">{rows.length} of {data.length} shown</p>
      <SimpleTable
        headers={columns.map((c) => c.label)}
        align={columns.map((c) => c.align ?? "left")}
        rows={rows.map((r) => columns.map((c) => (c.render ? c.render(r) : String(r[c.key] ?? ""))))}
        maxHeight={maxHeight}
        emptyText="Nothing matches your search."
      />
    </div>
  );
}

/* ───────────────────────── Flashcards ───────────────────────── */

export interface Flashcard {
  front: string;
  back: string;
}

export interface FlashcardToolProps {
  storageKey: string;
  initialCards?: Flashcard[];
  frontLabel?: string;
  backLabel?: string;
}

export function FlashcardTool({ storageKey, initialCards = [], frontLabel = "Front", backLabel = "Back" }: FlashcardToolProps) {
  const [cards, setCards] = useLocalStorageState<Flashcard[]>(`cards:${storageKey}`, initialCards);
  const [known, setKnown] = useLocalStorageState<Record<string, boolean>>(`cards:${storageKey}:known`, {});
  const [mode, setMode] = useState<"study" | "edit">("study");
  const [order, setOrder] = useState<number[] | null>(null);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [bulk, setBulk] = useState("");

  const deck = (order ?? cards.map((_, i) => i)).filter((i) => i < cards.length);
  const idx = deck[Math.min(pos, Math.max(0, deck.length - 1))];
  const card = idx !== undefined ? cards[idx] : undefined;
  const knownCount = cards.filter((c) => known[c.front]).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant={mode === "study" ? "primary" : "outline"} onClick={() => setMode("study")}>Study</Button>
        <Button size="sm" variant={mode === "edit" ? "primary" : "outline"} onClick={() => setMode("edit")}>Edit cards ({cards.length})</Button>
        <span className="ml-auto text-xs text-zinc-500">{knownCount} of {cards.length} marked known</span>
      </div>

      {mode === "study" ? (
        cards.length === 0 ? (
          <Alert tone="info">No cards yet. Switch to “Edit cards” to add some.</Alert>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="flex min-h-[220px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
              aria-label="Flip card"
            >
              <span className="text-xs uppercase tracking-wide text-zinc-400">{flipped ? backLabel : frontLabel}</span>
              <span className="whitespace-pre-line text-2xl font-semibold text-zinc-900 dark:text-zinc-50">{card ? (flipped ? card.back : card.front) : ""}</span>
              <span className="text-xs text-zinc-400">Click to flip</span>
            </button>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button variant="outline" icon={<ChevronLeft />} disabled={pos === 0} onClick={() => { setPos((p) => p - 1); setFlipped(false); }}>Previous</Button>
              <span className="text-sm tabular-nums text-zinc-600 dark:text-zinc-400">{Math.min(pos + 1, deck.length)} / {deck.length}</span>
              <Button variant="outline" icon={<ChevronRight />} disabled={pos >= deck.length - 1} onClick={() => { setPos((p) => p + 1); setFlipped(false); }}>Next</Button>
              <Button variant="secondary" icon={<Check />} onClick={() => card && setKnown((k) => ({ ...k, [card.front]: !k[card.front] }))}>
                {card && known[card.front] ? "Unmark known" : "I know this"}
              </Button>
              <Button variant="ghost" icon={<Shuffle />} onClick={() => { setOrder(shuffle(cards.map((_, i) => i))); setPos(0); setFlipped(false); }}>Shuffle</Button>
              <Button variant="ghost" onClick={() => { setOrder(cards.map((_, i) => i).filter((i) => !known[cards[i].front])); setPos(0); setFlipped(false); }}>Only unknown</Button>
            </div>
          </>
        )
      ) : (
        <Card className="flex flex-col gap-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Add cards one per line as <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">front | back</code>.</p>
          <Textarea rows={6} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={"bonjour | hello\nmerci | thank you"} />
          <div className="flex flex-wrap gap-2">
            <Button
              icon={<Plus />}
              disabled={!bulk.trim()}
              onClick={() => {
                const add = bulk
                  .split("\n")
                  .map((l) => l.split("|"))
                  .filter((p) => p.length >= 2 && p[0].trim() && p[1].trim())
                  .map((p) => ({ front: p[0].trim(), back: p.slice(1).join("|").trim() }));
                setCards((c) => [...c, ...add]);
                setBulk("");
                setOrder(null);
              }}
            >
              Add cards
            </Button>
            <Button variant="ghost" icon={<Trash2 />} disabled={cards.length === 0} onClick={() => { if (window.confirm("Delete all cards?")) { setCards([]); setKnown({}); setOrder(null); setPos(0); } }}>
              Delete all
            </Button>
          </div>
          <SimpleTable
            headers={[frontLabel, backLabel, ""]}
            rows={cards.map((c, i) => [c.front, c.back, <Button key={i} size="sm" variant="ghost" aria-label="Delete card" icon={<X />} onClick={() => { setCards((cs) => cs.filter((_, j) => j !== i)); setOrder(null); }} />])}
            maxHeight={360}
          />
        </Card>
      )}
    </div>
  );
}

/* ───────────────────────── Quiz ───────────────────────── */

export interface QuizQuestion {
  q: string;
  /** Multiple choice options; omit for typed answers. */
  options?: string[];
  /** Correct option text, or accepted typed answer(s). */
  answer: string | string[];
  explanation?: string;
}

export interface QuizToolProps {
  /** Called when a quiz starts (on click), so it may use randomness. */
  makeQuestions: () => QuizQuestion[];
  title?: string;
  /** Compare typed answers ignoring case and extra spaces (default true). */
  lenient?: boolean;
}

export function QuizTool({ makeQuestions, title = "Quiz", lenient = true }: QuizToolProps) {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [answers, setAnswers] = useState<boolean[]>([]);

  const norm = (s: string) => (lenient ? s.trim().toLowerCase().replace(/\s+/g, " ") : s);
  const start = () => {
    setQuestions(makeQuestions());
    setI(0);
    setPicked(null);
    setTyped("");
    setAnswers([]);
  };

  if (!questions) {
    return (
      <Card className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{title}</p>
        <Button onClick={start}>Start</Button>
      </Card>
    );
  }

  if (i >= questions.length) {
    const score = answers.filter(Boolean).length;
    return (
      <Card className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-sm text-zinc-500">Your score</p>
        <p className="text-4xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">{score} / {questions.length}</p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{Math.round((score / Math.max(1, questions.length)) * 100)}% correct</p>
        <Button icon={<RotateCcw />} onClick={start}>Try again</Button>
      </Card>
    );
  }

  const cur = questions[i];
  const accepted = (Array.isArray(cur.answer) ? cur.answer : [cur.answer]).map(norm);
  const submitted = picked !== null;
  const correct = submitted && accepted.includes(norm(picked));

  const submit = (value: string) => {
    if (submitted) return;
    setPicked(value);
    setAnswers((a) => [...a, accepted.includes(norm(value))]);
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span>Question {i + 1} of {questions.length}</span>
        <span>{answers.filter(Boolean).length} correct</span>
      </div>
      <p className="whitespace-pre-line text-lg font-semibold text-zinc-900 dark:text-zinc-100">{cur.q}</p>
      {cur.options ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {cur.options.map((o) => {
            const isAnswer = accepted.includes(norm(o));
            return (
              <button
                key={o}
                type="button"
                disabled={submitted}
                onClick={() => submit(o)}
                className={cn(
                  "rounded-[10px] border px-4 py-3 text-left text-sm transition-colors",
                  !submitted && "border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-600 dark:hover:bg-zinc-900",
                  submitted && isAnswer && "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200",
                  submitted && picked === o && !isAnswer && "border-red-500 bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200",
                  submitted && picked !== o && !isAnswer && "border-zinc-200 opacity-60 dark:border-zinc-800",
                )}
              >
                {o}
              </button>
            );
          })}
        </div>
      ) : (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) submit(typed); }}>
          <Input aria-label="Your answer" value={typed} disabled={submitted} onChange={(e) => setTyped(e.target.value)} placeholder="Type your answer" />
          <Button type="submit" disabled={submitted || !typed.trim()}>Check</Button>
        </form>
      )}
      {submitted && (
        <Alert tone={correct ? "success" : "error"} title={correct ? "Correct!" : `Not quite. Answer: ${Array.isArray(cur.answer) ? cur.answer[0] : cur.answer}`}>
          {cur.explanation}
        </Alert>
      )}
      {submitted && (
        <div>
          <Button onClick={() => { setI((n) => n + 1); setPicked(null); setTyped(""); }}>
            {i + 1 === questions.length ? "See score" : "Next question"}
          </Button>
        </div>
      )}
    </Card>
  );
}
