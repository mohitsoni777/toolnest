"use client";

import { TextTool, numOrNull, str, num, type FieldDef, type Values } from "@/components/tool-kit";
import { CopyButton, SimpleTable } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { countWordsIn, formatTime } from "../../_shared/text-p0w2-1/text-core";
import { Section, Tiles } from "../../_shared/text-p0w2-1/analysis-ui";
import { buildTimes, reportText, type Pace, type TimeRow } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "pace",
    label: "Reader or speaker",
    default: "average",
    width: "full",
    options: [
      { value: "slow", label: "Slow" },
      { value: "average", label: "Average" },
      { value: "fast", label: "Fast" },
      { value: "custom", label: "Custom" },
    ],
  },
  { type: "number", key: "custom", label: "Custom speed", default: 200, min: 1, max: 2000, optional: true, suffix: "words/min", showIf: (v) => v.pace === "custom" },
  { type: "number", key: "images", label: "Images in the text (optional)", default: 0, min: 0, max: 200, optional: true, hint: "Adds 12 s for the first image, 11 s for the second, down to 3 s." },
];

function rows(list: TimeRow[]) {
  return list.map((r) => [<span key={r.label} className={r.selected ? "font-semibold" : undefined}>{r.label}</span>, `${r.wpm}`, formatTime(r.seconds), <span key={r.note} className="text-xs text-zinc-500 dark:text-zinc-400">{r.note}</span>]);
}

function Panel({ text, o }: { text: string; o: Values }) {
  const words = countWordsIn(text);
  const t = buildTimes(words, str(o, "pace", "average") as Pace, numOrNull(o, "custom"), num(o, "images", 0));
  const headers = ["Speed", "Words/min", "Time", "Typical for"];
  return (
    <div className="flex flex-col gap-5">
      <Tiles
        items={[
          { label: "Reading time", value: words ? formatTime(t.readSeconds) : "0 sec", highlight: true, hint: t.imageSeconds ? `includes ${formatTime(t.imageSeconds)} for images` : undefined },
          { label: "Speaking time", value: words ? formatTime(t.speakSeconds) : "0 sec" },
          { label: "Words", value: formatNumber(words, { decimals: 0 }) },
          { label: "Blog label", value: t.label || "—" },
        ]}
      />
      <div>
        <CopyButton text={t.label} label="Copy “min read” label" disabled={!t.label} />
      </div>
      <Section title="Reading time by speed">
        <SimpleTable headers={headers} align={["left", "right", "right", "left"]} rows={rows(t.reading)} />
      </Section>
      <Section title="Speaking time by speed">
        <SimpleTable headers={headers} align={["left", "right", "right", "left"]} rows={rows(t.speaking)} />
      </Section>
      <div>
        <CopyButton text={reportText(words, t)} label="Copy report" disabled={!words} />
      </div>
    </div>
  );
}

export default function ReadingTimeCalculator() {
  return (
    <TextTool
      options={options}
      storageKey="reading-time-calculator"
      hideOutput
      stats={false}
      inputLabel="Text to time"
      inputRows={9}
      placeholder="Paste your article, speech or script here…"
      sample={"Good writing respects the reader's time. Before you publish a post or give a talk, it helps to know how long it will take. A short post of about six hundred words takes most adults two to three minutes to read. The same words, spoken aloud at a calm pace, take closer to five minutes, because people talk more slowly than they read.\n\nUse the speeds below to plan for your audience."}
      renderExtra={(input, o) => <Panel text={input} o={o} />}
    />
  );
}
