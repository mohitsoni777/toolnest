"use client";

import { TextTool, numOrNull, str, bool, type FieldDef, type Values } from "@/components/tool-kit";
import { Progress, SimpleTable } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { formatTime } from "../../_shared/text-p0w2-1/text-core";
import { ReportActions, Section, ShareBar, Tiles } from "../../_shared/text-p0w2-1/analysis-ui";
import { SPEAK_WPM, READ_WPM, buildReport, keywordsCsv, reportToText } from "./logic";

const options: FieldDef[] = [
  { type: "number", key: "goal", label: "Word goal (optional)", default: null, min: 1, optional: true, suffix: "words", placeholder: "e.g. 500" },
  {
    type: "segmented",
    key: "phrase",
    label: "Keyword density for",
    default: "1",
    options: [
      { value: "1", label: "Words" },
      { value: "2", label: "2-word phrases" },
      { value: "3", label: "3-word phrases" },
    ],
  },
  { type: "toggle", key: "common", label: "Ignore common words in keyword density", default: true, hint: "Skips words such as the, and, of, to.", width: "full" },
];

const n = (x: number) => formatNumber(x, { decimals: 0 });

function Panel({ text, o }: { text: string; o: Values }) {
  const phrase = Number(str(o, "phrase", "1")) || 1;
  const r = buildReport(text, { phrase, ignoreCommon: bool(o, "common") });
  const goal = numOrNull(o, "goal");
  const empty = r.words === 0;
  return (
    <div className="flex flex-col gap-5">
      <Tiles
        items={[
          { label: "Words", value: n(r.words), highlight: true },
          { label: "Characters", value: n(r.characters) },
          { label: "Characters (no spaces)", value: n(r.charactersNoSpaces) },
          { label: "Sentences", value: n(r.sentences) },
          { label: "Paragraphs", value: n(r.paragraphs) },
          { label: "Unique words", value: n(r.uniqueWords) },
          { label: "Average word length", value: formatNumber(r.avgWordLength, { decimals: 1 }), unit: "letters" },
          { label: "Reading time", value: formatTime(r.readSeconds), hint: `at ${READ_WPM} words per minute` },
          { label: "Speaking time", value: formatTime(r.speakSeconds), hint: `at ${SPEAK_WPM} words per minute` },
          { label: "Longest word", value: r.longestWord || "—" },
          { label: "Shortest word", value: r.shortestWord || "—" },
        ]}
      />
      {goal !== null && goal > 0 && (
        <Progress
          value={(r.words / goal) * 100}
          label={r.words >= goal ? `Goal reached: ${n(r.words)} of ${n(goal)} words (${n(r.words - goal)} over)` : `${n(r.words)} of ${n(goal)} words, ${n(goal - r.words)} to go`}
        />
      )}
      <Section title={`Keyword density (${phrase === 1 ? "words" : `${phrase}-word phrases`})`} aside={<ReportActions report={reportToText(r)} filename="word-count-report.txt" csv={keywordsCsv(r)} csvFilename="keywords.csv" disabled={empty} />}>
        <SimpleTable
          headers={["Keyword", "Times used", "Density", ""]}
          align={["left", "right", "right", "left"]}
          rows={r.keywords.map((k) => [k.term, k.count, `${formatNumber(k.density, { decimals: 2 })}%`, <ShareBar key={k.term} ratio={k.density / Math.max(1, r.keywords[0].density)} />])}
          emptyText={empty ? "Type or paste text to see which words you use most." : "No keyword is used twice yet."}
        />
      </Section>
    </div>
  );
}

export default function WordCounter() {
  return (
    <TextTool
      options={options}
      storageKey="word-counter"
      hideOutput
      stats={false}
      inputLabel="Your text"
      inputRows={10}
      placeholder="Type or paste your text here to count words…"
      sample={"Writing every day builds a habit. A habit of writing makes ideas clearer, and clear ideas make better writing.\n\nShort sentences help. Long sentences, when they are well built, can carry more meaning, but readers get tired of them quickly. Mix both, and keep your writing simple."}
      renderExtra={(input, o) => <Panel text={input} o={o} />}
    />
  );
}
