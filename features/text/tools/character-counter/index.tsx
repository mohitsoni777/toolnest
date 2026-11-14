"use client";

import { TextTool, numOrNull, str, type FieldDef, type Values } from "@/components/tool-kit";
import { Alert, Progress, SimpleTable } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { ReportActions, Section, Tiles } from "../../_shared/text-p0w2-1/analysis-ui";
import { LIMIT_PRESETS, countChars, resolveLimit, statsToReport } from "./logic";

const options: FieldDef[] = [
  {
    type: "select",
    key: "limit",
    label: "Check against a limit",
    default: "none",
    hint: "Platforms change their rules, so confirm the current limit before you publish.",
    options: [{ value: "none", label: "No limit" }, ...LIMIT_PRESETS.map((p) => ({ value: p.value, label: p.label })), { value: "custom", label: "Custom limit…" }],
  },
  { type: "number", key: "custom", label: "Custom limit", default: 500, min: 1, optional: true, suffix: "characters", showIf: (v) => v.limit === "custom" },
];

const n = (x: number) => formatNumber(x, { decimals: 0 });
const show = (c: string) => (c === " " ? "space" : c === "\n" ? "line break" : c === "\t" ? "tab" : c);

function Panel({ text, o }: { text: string; o: Values }) {
  const s = countChars(text);
  const limit = resolveLimit(str(o, "limit", "none"), numOrNull(o, "custom"));
  return (
    <div className="flex flex-col gap-5">
      <Tiles
        items={[
          { label: "Characters (with spaces)", value: n(s.characters), highlight: true },
          { label: "Characters (no spaces)", value: n(s.charactersNoSpaces) },
          { label: "Letters", value: n(s.letters) },
          { label: "Digits", value: n(s.digits) },
          { label: "Spaces", value: n(s.spaces), hint: `${n(s.tabs)} tabs, ${n(s.lineBreaks)} line breaks` },
          { label: "Symbols & punctuation", value: n(s.symbols) },
          { label: "Emojis", value: n(s.emojis) },
          { label: "Invisible characters", value: n(s.invisible), hint: "zero-width, soft hyphen…" },
        ]}
      />
      {limit !== null && (
        <div className="flex flex-col gap-2">
          <Progress value={(s.characters / limit) * 100} label={`${n(s.characters)} of ${n(limit)} characters`} />
          {s.characters > limit ? <Alert tone="warning">{n(s.characters - limit)} characters over the limit.</Alert> : <p className="text-xs text-zinc-500 dark:text-zinc-400">{n(limit - s.characters)} characters left.</p>}
        </div>
      )}
      <Section title="Unicode and size" aside={<ReportActions report={statsToReport(s)} filename="character-count-report.txt" disabled={s.characters === 0} />}>
        <Tiles
          items={[
            { label: "Unicode code points", value: n(s.codePoints) },
            { label: "UTF-16 code units", value: n(s.utf16Units), hint: "JavaScript string length" },
            { label: "UTF-8 bytes", value: n(s.utf8Bytes) },
            { label: "Unique characters", value: n(s.unique) },
          ]}
        />
      </Section>
      <Section title="Most frequent characters">
        <SimpleTable
          headers={["Character", "Times used"]}
          align={["left", "right"]}
          rows={s.top.map((t) => [<span key={t.char} className="font-mono">{show(t.char)}</span>, t.count])}
          emptyText="Type or paste text to see which characters you use most."
        />
      </Section>
    </div>
  );
}

export default function CharacterCounter() {
  return (
    <TextTool
      options={options}
      storageKey="character-counter"
      hideOutput
      stats={false}
      inputLabel="Your text"
      inputRows={9}
      placeholder="Type or paste your text here to count characters…"
      sample={"Big news! Our spring sale starts Friday 🎉 Save up to 40% on everything in store. Café-style coffee, fresh bread & more."}
      renderExtra={(input, o) => <Panel text={input} o={o} />}
    />
  );
}
