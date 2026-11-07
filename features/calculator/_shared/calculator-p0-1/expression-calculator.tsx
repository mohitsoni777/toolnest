"use client";

import { useLayoutEffect, useReducer, useState, type ReactNode } from "react";
import { Badge, Button, Card, CopyButton, Kbd, Segmented, SectionTitle } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { cn } from "@/lib/cn";
import { toolPath } from "@/lib/site";
import { INITIAL_STATE, applyMemory, calcReducer, closeBrackets, plainText, prettyMinus, type KeyKind, type Variant } from "./calc-state";
import { evaluate, formatResult, type AngleMode } from "./expression";

interface HistoryItem {
  expr: string;
  result: string;
}

/** Saved data comes from the browser, so check its shape before trusting it. */
const isHistoryItem = (x: unknown): x is HistoryItem =>
  typeof x === "object" && x !== null && typeof (x as HistoryItem).expr === "string" && typeof (x as HistoryItem).result === "string";

type Tone = "num" | "op" | "fn" | "eq" | "clear" | "on";

const TONES: Record<Tone, string> = {
  num: "border border-zinc-200 bg-white text-base text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800",
  op: "bg-zinc-100 text-base text-zinc-900 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700",
  fn: "border border-zinc-200 bg-zinc-50 text-xs text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:bg-zinc-800",
  eq: "bg-zinc-900 text-lg text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200",
  clear: "bg-red-50 text-base text-red-700 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-950",
  on: "bg-blue-600 text-xs text-white hover:bg-blue-700",
};

interface KeySpec {
  id: string;
  label: ReactNode;
  aria: string;
  tone: Tone;
  run: () => void;
  pressed?: boolean;
  disabled?: boolean;
  className?: string;
}

function Key({ spec }: { spec: KeySpec }) {
  return (
    <button
      type="button"
      aria-label={spec.aria}
      title={spec.aria}
      aria-pressed={spec.pressed}
      disabled={spec.disabled}
      // Keep keyboard focus in the display so typing keeps working after a tap.
      onMouseDown={(e) => e.preventDefault()}
      onClick={spec.run}
      className={cn(
        "flex h-11 min-w-0 select-none items-center justify-center rounded-[10px] px-1 font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
        TONES[spec.tone],
        spec.className,
      )}
    >
      {spec.label}
    </button>
  );
}

const sup = (base: string, exp: string) => (
  <span>
    {base}
    <sup className="text-[0.7em]">{exp}</sup>
  </span>
);

export interface ExpressionCalculatorProps {
  variant: Variant;
  /** Prefix for the saved history, memory and angle setting (use the tool slug). */
  storageKey: string;
}

export function ExpressionCalculator({ variant, storageKey }: ExpressionCalculatorProps) {
  const scientific = variant === "scientific";
  const [state, dispatch] = useReducer(calcReducer, INITIAL_STATE);
  const [storedAngle, setAngle] = useLocalStorageState<AngleMode>(`${storageKey}:angle`, "deg");
  const [storedMemory, setMemory] = useLocalStorageState<number | null>(`${storageKey}:memory`, null);
  const [storedHistory, setHistory, clearHistory] = useLocalStorageState<HistoryItem[]>(`${storageKey}:history`, []);
  const angle: AngleMode = storedAngle === "rad" ? "rad" : "deg";
  const memory = typeof storedMemory === "number" && Number.isFinite(storedMemory) ? storedMemory : null;
  const history = Array.isArray(storedHistory) ? storedHistory.filter(isHistoryItem) : [];
  const [second, setSecond] = useState(false);
  const [hyp, setHyp] = useState(false);
  // The display element is kept in state (a callback ref) so event handlers can read its caret.
  const [inputEl, setInputEl] = useState<HTMLInputElement | null>(null);

  // Put the caret where the reducer says it should be after every change.
  useLayoutEffect(() => {
    if (inputEl && document.activeElement === inputEl && (inputEl.selectionStart !== state.start || inputEl.selectionEnd !== state.end)) {
      inputEl.setSelectionRange(state.start, state.end);
    }
  }, [state, inputEl]);

  const evaluated = state.expr.trim() ? evaluate(state.expr, { angle }) : null;
  const value = evaluated?.ok ? evaluated.value : null;
  const previewText = value !== null ? prettyMinus(formatResult(value, { group: true })) : null;
  const showPreview = previewText !== null && previewText !== state.expr;
  const answer = history[0]?.result ?? null;

  function selection(): { start: number; end: number } {
    if (!inputEl) return { start: state.end, end: state.end };
    return { start: inputEl.selectionStart ?? state.end, end: inputEl.selectionEnd ?? state.end };
  }

  function refocus() {
    // On touch screens, focusing the display would pop up the system keyboard over the keypad.
    if (window.matchMedia("(pointer: coarse)").matches) return;
    inputEl?.focus({ preventScroll: true });
  }

  function press(text: string, kind: KeyKind) {
    dispatch({ type: "insert", text, kind, selection: selection() });
    refocus();
  }

  function equals() {
    if (!state.expr.trim()) return;
    const res = evaluate(state.expr, { angle });
    if (!res.ok) {
      dispatch({ type: "error", message: res.error });
      return;
    }
    const text = formatResult(res.value);
    const full = closeBrackets(state.expr.trim());
    if (prettyMinus(text) !== full.replace(/\s/g, "")) {
      setHistory((h) => [{ expr: full, result: text }, ...(Array.isArray(h) ? h.filter(isHistoryItem) : [])].slice(0, 50));
    }
    dispatch({ type: "result", expr: full, result: text });
    refocus();
  }

  function memoryKey(op: "mc" | "mr" | "mplus" | "mminus" | "ms") {
    if (op === "mc") {
      setMemory(null);
    } else if (op === "mr") {
      if (memory !== null) press(prettyMinus(formatResult(memory)), "value");
    } else if (value === null) {
      dispatch({ type: "error", message: "Enter a valid number or expression first, then store it in memory." });
    } else {
      const apply = op === "ms" ? "ms" : op === "mplus" ? "mplus" : "mminus";
      setMemory((m) => applyMemory(m, apply, value));
    }
    refocus();
  }

  const fn = (id: string, label: ReactNode, aria: string, text: string, kind: KeyKind = "func", tone: Tone = "fn"): KeySpec => ({
    id,
    label,
    aria,
    tone,
    run: () => press(text, kind),
  });

  const afterFunction = () => {
    setSecond(false);
    setHyp(false);
  };

  const trig = (base: "sin" | "cos" | "tan", aria: string): KeySpec => {
    const name = `${second ? "a" : ""}${base}${hyp ? "h" : ""}`;
    return {
      id: base,
      label: second ? sup(`${base}${hyp ? "h" : ""}`, "−1") : `${base}${hyp ? "h" : ""}`,
      aria: `${second ? "inverse " : ""}${hyp ? "hyperbolic " : ""}${aria}`,
      tone: "fn",
      run: () => {
        press(`${name}(`, "func");
        afterFunction();
      },
    };
  };

  const padKeys: KeySpec[] = [
    { id: "ac", label: "AC", aria: "Clear all", tone: "clear", run: () => dispatch({ type: "clear" }) },
    { id: "bs", label: "⌫", aria: "Backspace", tone: "op", run: () => dispatch({ type: "backspace", selection: selection() }) },
    { id: "pct", label: "%", aria: "Percent", tone: "op", run: () => press("%", "postfix") },
    { id: "div", label: "÷", aria: "Divide", tone: "op", run: () => press("÷", "op") },
    ...["7", "8", "9"].map((d): KeySpec => ({ id: d, label: d, aria: d, tone: "num", run: () => press(d, "digit") })),
    { id: "mul", label: "×", aria: "Multiply", tone: "op", run: () => press("×", "op") },
    ...["4", "5", "6"].map((d): KeySpec => ({ id: d, label: d, aria: d, tone: "num", run: () => press(d, "digit") })),
    { id: "sub", label: "−", aria: "Subtract", tone: "op", run: () => press("−", "op") },
    ...["1", "2", "3"].map((d): KeySpec => ({ id: d, label: d, aria: d, tone: "num", run: () => press(d, "digit") })),
    { id: "add", label: "+", aria: "Add", tone: "op", run: () => press("+", "op") },
    { id: "neg", label: "±", aria: "Change sign", tone: "op", run: () => dispatch({ type: "negate" }) },
    { id: "0", label: "0", aria: "0", tone: "num", run: () => press("0", "digit") },
    { id: "dot", label: ".", aria: "Decimal point", tone: "num", run: () => press(".", "digit") },
    { id: "eq", label: "=", aria: "Equals", tone: "eq", run: equals },
  ];

  const functionKeys: KeySpec[] = [
    { id: "2nd", label: "2nd", aria: "Second function", tone: second ? "on" : "fn", pressed: second, run: () => setSecond((s) => !s) },
    { id: "hyp", label: "hyp", aria: "Hyperbolic functions", tone: hyp ? "on" : "fn", pressed: hyp, run: () => setHyp((h) => !h) },
    fn("pi", "π", "Pi", "π", "const"),
    fn("e", "e", "Euler's number e", "e", "const"),
    {
      id: "ans",
      label: "Ans",
      aria: "Insert previous answer",
      tone: "fn",
      disabled: answer === null,
      run: () => {
        if (answer !== null) press(prettyMinus(answer), "value");
      },
    },
    trig("sin", "sine"),
    trig("cos", "cosine"),
    trig("tan", "tangent"),
    fn("log", "log", "Logarithm base 10", "log("),
    fn("ln", "ln", "Natural logarithm", "ln("),
    {
      id: "sq",
      label: second ? sup("x", "3") : sup("x", "2"),
      aria: second ? "Cube" : "Square",
      tone: "fn",
      run: () => {
        press(second ? "^3" : "^2", "postfix");
        afterFunction();
      },
    },
    {
      id: "sqrt",
      label: second ? "∛" : "√",
      aria: second ? "Cube root" : "Square root",
      tone: "fn",
      run: () => {
        press(second ? "∛(" : "√(", "func");
        afterFunction();
      },
    },
    {
      id: "pow",
      label: second ? <span>ʸ√x</span> : sup("x", "y"),
      aria: second ? "Y-th root of x" : "x to the power y",
      tone: "fn",
      run: () => {
        if (second) press("root(", "func");
        else press("^", "op");
        afterFunction();
      },
    },
    fn("inv", "1/x", "Reciprocal", "^(−1)", "postfix"),
    fn("abs", "|x|", "Absolute value", "abs("),
    fn("fact", "n!", "Factorial", "!", "postfix"),
    fn("ncr", "nCr", "Combinations", "nCr("),
    fn("npr", "nPr", "Permutations", "nPr("),
    fn("mod", "mod", "Modulo (remainder)", " mod ", "op"),
    fn("exp", "×10ˣ", "Times ten to the power", "×10^(", "op"),
    fn("open", "(", "Open bracket", "(", "open"),
    fn("close", ")", "Close bracket", ")", "close"),
    fn("comma", ",", "Comma between values", ",", "comma"),
    fn("pow10", sup("10", "x"), "Ten to the power x", "10^("),
    fn("powe", sup("e", "x"), "e to the power x", "e^("),
  ];

  const memoryKeys: { id: "mc" | "mr" | "mplus" | "mminus" | "ms"; label: string; aria: string; disabled?: boolean }[] = [
    { id: "mc", label: "MC", aria: "Clear memory", disabled: memory === null },
    { id: "mr", label: "MR", aria: "Recall memory", disabled: memory === null },
    { id: "mplus", label: "M+", aria: "Add to memory" },
    { id: "mminus", label: "M−", aria: "Subtract from memory" },
    { id: "ms", label: "MS", aria: "Store in memory" },
  ];

  const historyText = history.map((h) => `${prettyMinus(h.expr)} = ${prettyMinus(h.result)}`).join("\n");
  const fontSize = state.expr.length > 22 ? "text-xl" : state.expr.length > 13 ? "text-2xl" : "text-3xl sm:text-4xl";

  return (
    <div className={cn("flex flex-col items-start gap-5", scientific ? "xl:flex-row" : "lg:flex-row")}>
      <div
        className={cn(
          "mx-auto flex w-full min-w-0 flex-col gap-3",
          scientific ? "max-w-3xl xl:mx-0 xl:w-[44rem] xl:shrink-0" : "max-w-md lg:mx-0 lg:w-[26rem] lg:shrink-0",
        )}
      >
        <Card padded={false} className="p-3 sm:p-4">
          <div className="mb-1 flex min-h-8 items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {scientific && (
                <Segmented<AngleMode>
                  size="sm"
                  aria-label="Angle unit"
                  value={angle}
                  onChange={setAngle}
                  options={[
                    { value: "deg", label: "DEG" },
                    { value: "rad", label: "RAD" },
                  ]}
                />
              )}
              {memory !== null && <Badge tone="blue">M = {formatResult(memory, { group: true })}</Badge>}
            </div>
            <CopyButton
              text={() => (value !== null ? formatResult(value) : plainText(state.expr))}
              label="Copy"
              disabled={value === null}
            />
          </div>
          <p className="h-5 truncate text-right text-sm text-zinc-500 dark:text-zinc-400">{state.prev}</p>
          <input
            ref={setInputEl}
            value={state.expr}
            onChange={(e) => dispatch({ type: "typed", value: e.target.value, caret: e.target.selectionStart ?? e.target.value.length, variant })}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === "=") {
                e.preventDefault();
                equals();
              } else if (e.key === "Escape") {
                dispatch({ type: "clear" });
              }
            }}
            inputMode="none"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Expression"
            placeholder="0"
            className={cn(
              "w-full min-w-0 bg-transparent text-right font-mono font-semibold tabular-nums text-zinc-900 outline-none",
              "placeholder:text-zinc-300 dark:text-zinc-50 dark:placeholder:text-zinc-700",
              fontSize,
            )}
          />
          <div className="min-h-6 text-right text-base tabular-nums text-zinc-500 dark:text-zinc-400" aria-live="polite">
            {state.error ? (
              <span role="alert" className="text-sm text-red-600 dark:text-red-400">
                {state.error}
              </span>
            ) : showPreview ? (
              <>= {previewText}</>
            ) : null}
          </div>
        </Card>

        <div className="grid grid-cols-5 gap-2" role="group" aria-label="Memory">
          {memoryKeys.map((k) => (
            <Key key={k.id} spec={{ id: k.id, label: k.label, aria: k.aria, tone: "fn", disabled: k.disabled, className: "h-8", run: () => memoryKey(k.id) }} />
          ))}
        </div>

        <div className={cn("grid gap-3", scientific && "sm:grid-cols-[5fr_4fr]")}>
          {scientific && (
            <div className="grid grid-cols-5 gap-2" role="group" aria-label="Scientific functions">
              {functionKeys.map((k) => (
                <Key key={k.id} spec={k} />
              ))}
            </div>
          )}
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="Number pad">
            {padKeys.map((k) => (
              <Key key={k.id} spec={k} />
            ))}
          </div>
        </div>

        <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          Click the display and type with your keyboard. <Kbd>Enter</Kbd> calculates and <Kbd>Esc</Kbd> clears.
          {scientific
            ? " Functions take brackets, for example sin(30), log(100) or nCr(5,2). Use ^ for powers and ! for factorials."
            : " The % key works like on a phone: 200 + 10% = 220."}
        </p>
        {!scientific && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Need sin, cos, log or powers? Open the <a className="font-medium underline underline-offset-2" href={toolPath("calculator", "scientific-calculator")}>Scientific Calculator</a>.
          </p>
        )}
      </div>

      <div className={cn("w-full min-w-0", scientific ? "xl:flex-1" : "lg:flex-1")}>
        <Card>
          <SectionTitle
            aside={
              <div className="flex flex-wrap items-center justify-end gap-1">
                <CopyButton text={historyText} label="Copy" disabled={history.length === 0} />
                <Button size="sm" variant="ghost" disabled={history.length === 0} onClick={() => clearHistory()}>
                  Clear
                </Button>
              </div>
            }
          >
            History
          </SectionTitle>
          {history.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Finished calculations appear here and stay on this device. Tap an entry to reuse it.</p>
          ) : (
            <ul className="max-h-[26rem] divide-y divide-zinc-100 overflow-auto dark:divide-zinc-800">
              {history.map((h, i) => (
                <li key={`${i}-${h.expr}`} className="flex flex-col items-end py-2">
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ type: "load", expr: prettyMinus(h.expr) });
                      refocus();
                    }}
                    aria-label={`Edit expression ${prettyMinus(h.expr)}`}
                    className="max-w-full truncate rounded px-1 text-sm text-zinc-500 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 dark:text-zinc-400 dark:hover:text-zinc-100"
                  >
                    {prettyMinus(h.expr)} =
                  </button>
                  <button
                    type="button"
                    onClick={() => press(prettyMinus(h.result), "value")}
                    aria-label={`Use result ${prettyMinus(h.result)}`}
                    className="max-w-full truncate rounded px-1 text-lg font-semibold tabular-nums text-zinc-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 dark:text-zinc-50"
                  >
                    {prettyMinus(formatResult(Number(h.result), { group: true }))}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
