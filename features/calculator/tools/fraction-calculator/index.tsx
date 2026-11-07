"use client";

import type { ReactNode } from "react";
import { ArrowLeftRight, CornerDownLeft, RotateCcw } from "lucide-react";
import { Alert, Button, Card, CopyButton, Field, Input, Segmented, Stat } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { cn } from "@/lib/cn";
import {
  OP_SYMBOL,
  compare,
  conversions,
  equivalentFractions,
  formatFrac,
  parseFractionText,
  readParts,
  reduce,
  simplifySteps,
  solve,
  type Frac,
  type FractionParts,
  type Op,
} from "./logic";

type Mode = "calculate" | "simplify";

interface State {
  mode: Mode;
  op: Op;
  a: FractionParts;
  b: FractionParts;
  text: string;
}

const DEFAULT_STATE: State = {
  mode: "calculate",
  op: "add",
  a: { whole: "", num: "1", den: "2" },
  b: { whole: "", num: "1", den: "3" },
  text: "18/24",
};

const OPS: { value: Op; label: string; name: string }[] = [
  { value: "add", label: "+", name: "plus" },
  { value: "sub", label: "−", name: "minus" },
  { value: "mul", label: "×", name: "times" },
  { value: "div", label: "÷", name: "divided by" },
];

/** Show ASCII minus signs as a proper minus. */
const ui = (s: string) => s.replace(/-/g, "−");

const cleanInt = (raw: string): string => {
  const t = raw.replace(/−/g, "-").replace(/[^\d-]/g, "");
  return ((t.startsWith("-") ? "-" : "") + t.replace(/-/g, "")).slice(0, 300);
};

const isNegative = (p: FractionParts): boolean => (p.whole.trim() !== "" ? p.whole.startsWith("-") : p.num.startsWith("-"));

function toggleNegative(p: FractionParts): FractionParts {
  const flip = (s: string) => (s.startsWith("-") ? s.slice(1) : `-${s}`);
  return p.whole.trim() !== "" ? { ...p, whole: flip(p.whole) } : { ...p, num: flip(p.num) };
}

/** A fraction drawn the way it's written on paper: numerator over a bar over the denominator. */
function Stacked({ n, d, className }: { n: string; d: string; className?: string }) {
  return (
    <span role="img" aria-label={`${ui(n)} over ${d}`} className={cn("inline-flex flex-col items-center align-middle leading-none", className)}>
      <span className="max-w-full break-all px-1 pb-1.5">{ui(n)}</span>
      <span aria-hidden className="h-[2px] w-full min-w-6 rounded-full bg-current" />
      <span className="max-w-full break-all px-1 pt-1.5">{d}</span>
    </span>
  );
}

function Answer({ f }: { f: Frac }): ReactNode {
  return f.d === BigInt(1) ? <span className="break-all">{ui(f.n.toString())}</span> : <Stacked n={f.n.toString()} d={f.d.toString()} />;
}

function FractionInput({ label, parts, onChange }: { label: string; parts: FractionParts; onChange: (p: FractionParts) => void }) {
  const box = "text-center tabular-nums";
  return (
    <fieldset className="flex flex-col items-center gap-2">
      <legend className="mb-1 w-full text-center text-sm font-medium text-zinc-800 dark:text-zinc-200">{label}</legend>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant={isNegative(parts) ? "primary" : "outline"}
          aria-pressed={isNegative(parts)}
          aria-label={`${label}: negative`}
          title="Make this number negative"
          onClick={() => onChange(toggleNegative(parts))}
        >
          −
        </Button>
        <div className="w-20">
          <Input
            aria-label={`${label}: whole number (optional)`}
            placeholder="whole"
            inputMode="numeric"
            autoComplete="off"
            className={box}
            value={parts.whole}
            onChange={(e) => onChange({ ...parts, whole: cleanInt(e.target.value) })}
          />
        </div>
        <div className="flex w-24 flex-col items-center gap-1.5">
          <Input
            aria-label={`${label}: numerator (top number)`}
            placeholder="top"
            inputMode="numeric"
            autoComplete="off"
            className={box}
            value={parts.num}
            onChange={(e) => onChange({ ...parts, num: cleanInt(e.target.value) })}
          />
          <span aria-hidden className="h-[2px] w-full rounded-full bg-zinc-900 dark:bg-zinc-100" />
          <Input
            aria-label={`${label}: denominator (bottom number)`}
            placeholder="bottom"
            inputMode="numeric"
            autoComplete="off"
            className={box}
            value={parts.den}
            onChange={(e) => onChange({ ...parts, den: cleanInt(e.target.value) })}
          />
        </div>
      </div>
    </fieldset>
  );
}

interface Outcome {
  value: Frac;
  /** What to show as the first line of the answer. */
  label: string;
  steps: string[];
  comparison?: { text: string; hint: string };
  /** Shown when the answer is not in lowest terms before simplifying. */
  unreduced?: string;
}

function outcome(state: State): Outcome {
  if (state.mode === "simplify") {
    const original = parseFractionText(state.text);
    return { value: original, label: "Simplified fraction", steps: simplifyStepsFor(state.text) };
  }
  const a = readParts(state.a, "the first fraction");
  const b = readParts(state.b, "the second fraction");
  const sol = solve(state.op, a.raw, b.raw, [a.note, b.note].filter((x): x is string => Boolean(x)));
  const ra = reduce(a.raw);
  const rb = reduce(b.raw);
  const c = compare(ra, rb);
  return {
    value: sol.result,
    label: "Answer",
    steps: sol.steps,
    unreduced: sol.raw.n !== sol.result.n || sol.raw.d !== sol.result.d ? formatFrac(sol.raw) : undefined,
    comparison: {
      text: c === 0 ? "The two fractions are equal" : c > 0 ? "The first fraction is larger" : "The second fraction is larger",
      hint: `${formatFrac(ra)} ${c === 0 ? "=" : c > 0 ? ">" : "<"} ${formatFrac(rb)}`,
    },
  };
}

function simplifyStepsFor(text: string): string[] {
  // Show the original reading of what was typed (for example 0.375 becomes 375/1000) before simplifying.
  const trimmed = text.trim();
  const parsed = parseFractionText(trimmed);
  const steps: string[] = [];
  const looksPlain = /^[+−-]?\d+\s*\/\s*\d+$/.test(trimmed);
  if (!looksPlain) steps.push(`${trimmed} as a fraction is ${formatFrac(parsed)}.`);
  const plain = /^([+-]?\d+)\s*\/\s*(\d+)$/.exec(trimmed.replace(/−/g, "-"));
  if (plain) return simplifySteps({ n: BigInt(plain[1]), d: BigInt(plain[2]) }, trimmed);
  steps.push(...simplifySteps(parsed, formatFrac(parsed)));
  return steps;
}

export default function FractionCalculator() {
  const [stored, setStored, reset] = useLocalStorageState<State>("calculator-fraction-calculator:state", DEFAULT_STATE);
  const state: State = { ...DEFAULT_STATE, ...stored, a: { ...DEFAULT_STATE.a, ...stored.a }, b: { ...DEFAULT_STATE.b, ...stored.b } };
  const update = (patch: Partial<State>) => setStored((p) => ({ ...DEFAULT_STATE, ...p, ...patch }));

  let result: Outcome | null = null;
  let message: string | null = null;
  try {
    result = outcome(state);
  } catch (e) {
    message = e instanceof Error ? e.message : "These values can't be used together.";
  }
  const conv = result ? conversions(result.value) : null;

  const copy = () => {
    if (!result || !conv) return "";
    return [
      `${result.label}: ${ui(formatFrac(result.value))}`,
      `Mixed number: ${ui(conv.mixed)}`,
      `Decimal: ${ui(conv.decimal)}`,
      `Percent: ${ui(conv.percent)}`,
    ].join("\n");
  };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Segmented<Mode>
            aria-label="Mode"
            value={state.mode}
            onChange={(mode) => update({ mode })}
            options={[
              { value: "calculate", label: "Calculate" },
              { value: "simplify", label: "Simplify & convert" },
            ]}
          />
          <Button size="sm" variant="ghost" icon={<RotateCcw />} onClick={() => reset()}>
            Reset
          </Button>
        </div>

        {state.mode === "calculate" ? (
          <>
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-center sm:gap-6">
              <FractionInput label="First fraction" parts={state.a} onChange={(a) => update({ a })} />
              <div className="flex flex-col items-center gap-2">
                <Segmented<Op>
                  aria-label="Operation"
                  value={state.op}
                  onChange={(op) => update({ op })}
                  options={OPS.map((o) => ({
                    value: o.value,
                    label: (
                      <>
                        <span aria-hidden>{o.label}</span>
                        <span className="sr-only">{o.name}</span>
                      </>
                    ),
                  }))}
                />
                <Button size="sm" variant="ghost" icon={<ArrowLeftRight />} onClick={() => update({ a: state.b, b: state.a })}>
                  Swap
                </Button>
              </div>
              <FractionInput label="Second fraction" parts={state.b} onChange={(b) => update({ b })} />
            </div>
            <p className="mt-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
              For a mixed number such as 2 3/4, type 2 in the &quot;whole&quot; box and 3 over 4 in the fraction. Leave the whole box empty for a plain fraction, or the fraction empty
              for a whole number.
            </p>
          </>
        ) : (
          <Field
            label="Fraction, mixed number or decimal"
            htmlFor="fraction-text"
            hint="Examples: 18/24, -7/3, 2 3/4, 0.375, 1.5/2. The calculator simplifies it and converts it to a mixed number, decimal and percent."
          >
            <Input
              id="fraction-text"
              value={state.text}
              placeholder="18/24"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => update({ text: e.target.value.slice(0, 600) })}
            />
          </Field>
        )}
      </Card>

      {message ? (
        <Alert tone={message.startsWith("Enter") ? "info" : "error"}>{message}</Alert>
      ) : (
        result &&
        conv && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Result</h2>
                <div className="flex items-center gap-2">
                  {state.mode === "calculate" && (
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<CornerDownLeft />}
                      onClick={() => update({ a: { whole: "", num: result.value.n.toString(), den: result.value.d.toString() } })}
                    >
                      Use as first fraction
                    </Button>
                  )}
                  <CopyButton text={copy} label="Copy" />
                </div>
              </div>
              <Stat highlight label={result.label} value={<Answer f={result.value} />} hint={result.unreduced ? `simplified from ${ui(result.unreduced)}` : undefined} />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Stat label="Mixed number" value={ui(conv.mixed)} />
                <Stat label="Decimal" value={ui(conv.decimal)} hint={conv.decimalIsInexact ? `digits in brackets repeat; about ${ui(conv.decimalRounded)}` : "exact"} />
                <Stat label="Percent" value={ui(conv.percent)} />
                {result.comparison ? (
                  <Stat label="Comparison" value={result.comparison.text} hint={ui(result.comparison.hint)} />
                ) : (
                  <Stat
                    label="Equivalent fractions"
                    value={result.value.d === BigInt(1) ? "None (whole number)" : equivalentFractions(result.value).map(ui).join(", ")}
                    hint="same value, bigger numbers"
                  />
                )}
              </div>
            </div>
            <Card className="min-w-0 self-start">
              <p className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Step by step</p>
              <ol className="list-decimal space-y-1.5 break-words pl-5 font-mono text-[13px] text-zinc-700 dark:text-zinc-300">
                {result.steps.map((s, i) => (
                  <li key={i}>{ui(s)}</li>
                ))}
              </ol>
            </Card>
          </div>
        )
      )}

      <details className="rounded-xl border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800">
        <summary className="cursor-pointer font-medium text-zinc-800 dark:text-zinc-200">How it&apos;s calculated</summary>
        <div className="mt-2 space-y-2 leading-relaxed text-zinc-600 dark:text-zinc-400">
          <p>
            <strong>Adding or subtracting</strong>: rewrite both fractions over their least common denominator, then add or subtract the numerators: a/b {OP_SYMBOL.add} c/d = (a × d{" "}
            {OP_SYMBOL.add} c × b) ÷ (b × d), reduced to lowest terms.
          </p>
          <p>
            <strong>Multiplying</strong>: multiply the numerators and the denominators. <strong>Dividing</strong>: multiply by the reciprocal of the second fraction.
          </p>
          <p>
            <strong>Simplifying</strong> divides the top and bottom by their greatest common divisor. All arithmetic uses exact integers of any size, so there is no rounding until
            the decimal and percent conversions, where repeating digits are shown in brackets.
          </p>
        </div>
      </details>
    </div>
  );
}
