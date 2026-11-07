"use client";

import { useId } from "react";
import { RotateCcw } from "lucide-react";
import { Alert, Button, Card, CopyButton, Input, Label, Select, SectionTitle, SimpleTable, Stat, Switch } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { cn } from "@/lib/cn";
import {
  FIELD_ORDER,
  MAX_INPUT_CHARS,
  asciiCharacter,
  baseLabel,
  baseOf,
  convertAll,
  signedRows,
  type FieldKey,
} from "./logic";
import { parseNumber, toBaseString } from "@/features/calculator/_shared/calculator-p0-1/bases";

interface State {
  source: FieldKey;
  text: string;
  customBase: number;
  upper: boolean;
  group: boolean;
  prefix: boolean;
  maxFractionDigits: number;
}

const DEFAULT_STATE: State = { source: "dec", text: "255", customBase: 36, upper: true, group: false, prefix: false, maxFractionDigits: 32 };

const TITLES: Record<Exclude<FieldKey, "custom">, string> = {
  bin: "Binary (base 2)",
  oct: "Octal (base 8)",
  dec: "Decimal (base 10)",
  hex: "Hexadecimal (base 16)",
};

const BASE_OPTIONS = Array.from({ length: 35 }, (_, i) => ({ value: String(i + 2), label: `Base ${i + 2}` }));
const FRACTION_OPTIONS = [8, 16, 24, 32, 48, 64].map((n) => ({ value: String(n), label: `${n} digits` }));

export default function NumberBaseConverter() {
  const [stored, setStored, reset] = useLocalStorageState<State>("calculator-number-base-converter:state", DEFAULT_STATE);
  const state: State = { ...DEFAULT_STATE, ...stored };
  const update = (patch: Partial<State>) => setStored((p) => ({ ...DEFAULT_STATE, ...p, ...patch }));
  const idBase = useId();

  const settings = { upper: state.upper, group: state.group, prefix: state.prefix, maxFractionDigits: state.maxFractionDigits };
  const result = convertAll(state.text, state.source, state.customBase, settings);
  const conv = result.ok ? result.value : null;

  function changeCustomBase(next: number) {
    // Keep the same value when the custom field is the one being typed in: only its digits change.
    if (state.source === "custom") {
      const parsed = parseNumber(state.text, state.customBase);
      if (parsed.ok) {
        update({ customBase: next, text: toBaseString(parsed.value, state.customBase, next, { upper: state.upper, maxFractionDigits: state.maxFractionDigits }).text });
        return;
      }
    }
    update({ customBase: next });
  }

  const ascii = conv ? asciiCharacter(conv.parsed) : null;
  const rows = conv ? signedRows(conv.parsed, state.upper) : [];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Type in any field</h2>
          <Button size="sm" variant="ghost" icon={<RotateCcw />} onClick={() => reset()}>
            Reset
          </Button>
        </div>
        {FIELD_ORDER.map((key) => {
          const base = baseOf(key, state.customBase);
          const id = `${idBase}-${key}`;
          const isSource = key === state.source;
          const out = conv?.outputs[key];
          const value = isSource ? state.text : (out?.display ?? "");
          const error = isSource && !result.ok ? result.error : null;
          return (
            <div key={key} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                {key === "custom" ? (
                  <div className="flex items-center gap-2">
                    <Label htmlFor={id} className="whitespace-nowrap">
                      Custom base
                    </Label>
                    <Select
                      aria-label="Custom base"
                      className="h-8 w-auto text-xs"
                      value={String(state.customBase)}
                      onChange={(v) => changeCustomBase(Number(v))}
                      options={BASE_OPTIONS}
                    />
                  </div>
                ) : (
                  <Label htmlFor={id}>{TITLES[key]}</Label>
                )}
                {out?.truncated && <span className="text-xs text-amber-700 dark:text-amber-400">cut off after {state.maxFractionDigits} digits</span>}
              </div>
              <div className="flex gap-2">
                <Input
                  id={id}
                  value={value}
                  maxLength={MAX_INPUT_CHARS}
                  placeholder={isSource ? `Type a ${baseLabel(base)} number` : "—"}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${id}-error` : undefined}
                  className={cn("font-mono", isSource && "border-zinc-400 dark:border-zinc-600")}
                  onChange={(e) => update({ source: key, text: e.target.value })}
                />
                <CopyButton text={out?.copy ?? ""} label="Copy" disabled={!out || !result.ok} />
              </div>
              {error && (
                <p id={`${id}-error`} role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}
            </div>
          );
        })}
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Spaces and underscores are ignored, and 0b, 0o and 0x prefixes are accepted. Negative numbers and fractions (such as 10.5) work too. Typing in one field updates all the others.
        </p>
      </Card>

      <div className="flex min-w-0 flex-col gap-5">
        <Card className="flex flex-col gap-3">
          <SectionTitle>Display options</SectionTitle>
          <Switch checked={state.upper} onChange={(upper) => update({ upper })} label="Uppercase letters" description="Show A to F (and beyond) in capitals." />
          <Switch checked={state.group} onChange={(group) => update({ group })} label="Group digits" description="Groups of 4 for binary and hex, 3 for octal and decimal." />
          <Switch checked={state.prefix} onChange={(prefix) => update({ prefix })} label="Show 0b, 0o and 0x prefixes" description="Also included when you copy a value." />
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`${idBase}-fraction`}>Digits after the point</Label>
            <Select
              id={`${idBase}-fraction`}
              className="w-auto"
              value={String(state.maxFractionDigits)}
              onChange={(v) => update({ maxFractionDigits: Number(v) })}
              options={FRACTION_OPTIONS}
            />
          </div>
        </Card>

        {conv && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Stat label="Bit length" value={`${conv.bits} bit${conv.bits === 1 ? "" : "s"}`} hint={`${Math.ceil(conv.bits / 8)} byte${Math.ceil(conv.bits / 8) === 1 ? "" : "s"} for the whole-number part`} />
              {ascii !== null && <Stat label="As an ASCII character" value={ascii === " " ? "(space)" : ascii} hint={`code ${conv.parsed.int.toString()}`} />}
            </div>
            {conv.anyTruncated && (
              <Alert tone="info">
                Some fractions don&apos;t end in the other bases (0.1 in decimal repeats forever in binary), so they are cut off after {state.maxFractionDigits} digits. Raise the number of
                digits after the point to see more.
              </Alert>
            )}
            {rows.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Stored in 8, 16, 32 and 64 bits</p>
                <SimpleTable
                  headers={["Bits", "Binary", "Hex", "Fits as"]}
                  rows={rows.map((r) => [r.bits, <span key="b" className="font-mono text-xs">{r.binary}</span>, <span key="h" className="font-mono text-xs">{r.hex}</span>, <span key="n" className="text-xs">{r.note}</span>])}
                  align={["left", "left", "left", "left"]}
                  maxHeight={300}
                />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Negative numbers use two&apos;s complement: invert every bit of the positive value and add 1.</p>
              </div>
            )}
          </>
        )}
      </div>

      <details className="rounded-xl border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800 lg:col-span-2">
        <summary className="cursor-pointer font-medium text-zinc-800 dark:text-zinc-200">How it&apos;s calculated</summary>
        <div className="mt-2 space-y-2 leading-relaxed text-zinc-600 dark:text-zinc-400">
          <p>
            The number you type is read digit by digit in its own base (value = d₀ × base⁰ + d₁ × base¹ + …) as an exact integer of any size, then written out in each other base by repeated
            division, remainder by remainder.
          </p>
          <p>
            Digits after the point are converted by repeated multiplication: multiply the fraction by the new base, take the whole part as the next digit, and repeat. If the fraction
            never reaches zero, the digits are cut off, never rounded.
          </p>
        </div>
      </details>
    </div>
  );
}
