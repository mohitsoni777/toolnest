"use client";

import { TextTool, bool, str, type FieldDef, type Values } from "@/components/tool-kit";
import { SimpleTable } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { ReportActions, Section, ShareBar, Tiles } from "../../_shared/text-p0w2-1/analysis-ui";
import { buildStats, frequencyCsv, parseKeywords, statsReportText } from "./logic";

const options: FieldDef[] = [
  {
    type: "select",
    key: "top",
    label: "Words to list",
    default: "25",
    options: [
      { value: "10", label: "Top 10" },
      { value: "25", label: "Top 25" },
      { value: "50", label: "Top 50" },
      { value: "100", label: "Top 100" },
    ],
  },
  { type: "toggle", key: "common", label: "Skip common words in the word list", default: true, hint: "Hides the, and, of, to…" },
  { type: "text", key: "keywords", label: "Keywords to track (optional)", default: "", optional: true, placeholder: "seo, content marketing", hint: "Separate words or phrases with commas.", width: "full" },
];

const n = (x: number, d = 0) => formatNumber(x, { decimals: d });
const clip = (s: string) => (s.length > 220 ? `${s.slice(0, 217)}…` : s);

function Panel({ text, o }: { text: string; o: Values }) {
  const top = Number(str(o, "top", "25")) || 25;
  const r = buildStats(text, { ignoreCommon: bool(o, "common"), keywords: parseKeywords(str(o, "keywords")) });
  const empty = r.words === 0;
  const shown = r.frequency.slice(0, top);
  const maxShare = shown[0]?.share || 1;
  return (
    <div className="flex flex-col gap-6">
      <Section title="Overview" aside={<ReportActions report={statsReportText(r, top)} filename="text-statistics-report.txt" csv={frequencyCsv(r)} csvFilename="word-frequency.csv" disabled={empty} />}>
        <Tiles
          items={[
            { label: "Words", value: n(r.words), highlight: true },
            { label: "Vocabulary size", value: n(r.vocabulary), hint: "different words" },
            { label: "Lexical diversity", value: `${n(r.diversity * 100, 1)}%`, hint: "unique ÷ total words" },
            { label: "Lexical density", value: `${n(r.lexicalDensity, 1)}%`, hint: "content words (estimate)" },
            { label: "Words used once", value: n(r.singles) },
            { label: "Sentences", value: n(r.sentences) },
            { label: "Average sentence", value: n(r.avgSentenceWords, 1), unit: "words" },
          ]}
        />
      </Section>
      <Section title="Sentence length">
        <SimpleTable
          headers={["", "Words", "Sentence"]}
          align={["left", "right", "left"]}
          rows={r.longest && r.shortest ? [["Longest", r.longest.words, clip(r.longest.text)], ["Shortest", r.shortest.words, clip(r.shortest.text)]] : []}
          emptyText="Type or paste text to see sentence statistics."
        />
      </Section>
      {r.readability ? (
        <Section title="Readability (English)">
          <Tiles
            items={[
              { label: "Flesch reading ease", value: n(r.readability.fleschEase, 1), hint: r.readingLevel },
              { label: "Flesch-Kincaid grade", value: n(r.readability.gradeLevel, 1), hint: "US school grade" },
              { label: "Syllables per word", value: n(r.readability.syllablesPerWord, 2), hint: "estimated" },
            ]}
          />
        </Section>
      ) : (
        !empty && <p className="text-xs text-zinc-500 dark:text-zinc-400">Readability scores are shown only for text that is mostly English.</p>
      )}
      <Section title={`Word frequency (top ${top})`}>
        <SimpleTable
          headers={["#", "Word", "Count", "Share of words", ""]}
          align={["right", "left", "right", "right", "left"]}
          maxHeight={420}
          rows={shown.map((f, i) => [i + 1, f.term, f.count, `${n(f.share, 2)}%`, <ShareBar key={f.term} ratio={f.share / maxShare} />])}
          emptyText="Type or paste text to see which words you use most."
        />
      </Section>
      {r.keywords.length > 0 && (
        <Section title="Tracked keywords">
          <SimpleTable headers={["Keyword", "Count", "Share of words"]} align={["left", "right", "right"]} rows={r.keywords.map((k) => [k.term, k.count, `${n(k.share, 2)}%`])} />
        </Section>
      )}
      <Section title="Words repeated back to back (likely typos)">
        <SimpleTable
          headers={["Word", "Times", "Where"]}
          align={["left", "right", "left"]}
          rows={r.repeats.map((p) => [p.word, p.count, `…${p.context}…`])}
          emptyText={empty ? "Type or paste text to check for repeated words." : "No repeated words found."}
        />
      </Section>
    </div>
  );
}

export default function TextStatistics() {
  return (
    <TextTool
      options={options}
      storageKey="text-statistics"
      hideOutput
      stats={false}
      inputLabel="Your text"
      inputRows={10}
      placeholder="Type or paste the text you want to analyze…"
      sample={"The city council met on Monday to discuss the new bike lanes. Council members said the lanes will make streets safer. Some residents said the lanes will remove too many parking spaces, and they asked the the council to wait.\n\nThe council voted to test the lanes for six months. After the test, the council will review the data and decide whether bike lanes should stay."}
      renderExtra={(input, o) => <Panel text={input} o={o} />}
    />
  );
}
