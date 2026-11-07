/**
 * Editing logic for the Basic and Scientific calculator keypads, kept free of React so it can be tested.
 *
 * The calculator edits one expression string. Keypad presses and typing both go through the
 * functions here, which keep the expression tidy (no "007", no "1.2.3", no "5+×") and decide what
 * happens right after "=": a digit starts a new calculation, an operator continues from the result.
 */
import { MAX_EXPRESSION_LENGTH, roundSignificant } from "./expression";

export type Variant = "basic" | "scientific";

/** What a key inserts, which decides the smart rules applied around it. */
export type KeyKind = "digit" | "op" | "postfix" | "func" | "const" | "value" | "open" | "close" | "comma";

export interface CalcState {
  expr: string;
  /** Selection inside `expr` after the last change (equal when it is just a caret). */
  start: number;
  end: number;
  /** True right after "=": a digit or function starts over, an operator continues from the result. */
  fresh: boolean;
  /** The expression that produced the current result, shown small above it. */
  prev: string;
  /** Message after a failed "=". */
  error: string | null;
}

export const INITIAL_STATE: CalcState = { expr: "", start: 0, end: 0, fresh: false, prev: "", error: null };

const BINARY_OPS = "+−×÷^";
const CONTINUES_RESULT = "+−×÷^%!²³) ";

/** Normalizes typed or pasted text: ASCII operators become × ÷ −, characters the calculator can't use are dropped. */
export function sanitizeInput(raw: string, variant: Variant): string {
  let s = raw.replace(/\*\*/g, "^");
  s = s.replace(/[*·⋅∙✕]/g, "×").replace(/[/∕]/g, "÷").replace(/[-–—]/g, "−").replace(/\r?\n/g, " ");
  s = s.replace(/=/g, "");
  if (variant === "basic") {
    s = s.replace(/[xX]/g, "×").replace(/[^0-9.+−×÷()%^\s]/g, "");
  } else {
    s = s.replace(/[^0-9A-Za-z_.+−×÷()%^!,²³√∛πτφ\s]/g, "");
  }
  return s.slice(0, MAX_EXPRESSION_LENGTH);
}

/** Show a stored result or history entry with the proper minus sign. */
export function prettyMinus(text: string): string {
  return text.replace(/-/g, "−");
}

/** Turns a displayed expression back into plain ASCII for copying into other apps. */
export function plainText(text: string): string {
  return text.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** Adds the closing brackets missing at the end, which is what "=" does: "sin(30" becomes "sin(30)". */
export function closeBrackets(expr: string): string {
  const open = openBrackets(expr);
  return open > 0 ? expr + ")".repeat(open) : expr;
}

function openBrackets(text: string): number {
  let depth = 0;
  for (const ch of text) {
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
  }
  return depth;
}

/** The number being typed at the end of `text`, or "" (only digits and a dot, not part of a name like log2). */
function trailingNumber(text: string): string {
  const m = /(?:^|[^A-Za-z0-9_.])(\d*\.?\d*)$/.exec(text);
  return m ? m[1] : "";
}

/** True when the text ends in something a new number must be multiplied with: ")", a constant, ! or %. */
function endsWithOperand(text: string): boolean {
  return /[)!%²³πτφ]$/.test(text) || /(?:^|[^A-Za-z0-9_])(?:pi|tau|phi|e)$/i.test(text);
}

function endsWithValue(text: string): boolean {
  return /[0-9.]$/.test(text) || endsWithOperand(text);
}

function done(expr: string, caret: number): CalcState {
  const c = clamp(caret, 0, expr.length);
  return { expr, start: c, end: c, fresh: false, prev: "", error: null };
}

/** Insert `text` (a key press) at the selection, applying the smart rules for its kind. */
export function insertKey(state: CalcState, text: string, kind: KeyKind, selection?: { start: number; end: number }): CalcState {
  let expr = state.expr;
  let start = selection?.start ?? state.start;
  let end = selection?.end ?? state.end;
  if (state.fresh) {
    if (kind === "op" || kind === "postfix") {
      start = end = expr.length;
    } else {
      expr = "";
      start = end = 0;
    }
  }
  start = clamp(start, 0, expr.length);
  end = clamp(end, start, expr.length);
  let before = expr.slice(0, start);
  const after = expr.slice(end);
  let insert = text;
  const ignore = (): CalcState => (state.fresh ? { ...state, error: null } : { ...state, start, end, error: null });

  switch (kind) {
    case "digit": {
      if (text === ".") {
        const token = trailingNumber(before);
        if (token.includes(".")) return ignore();
        if (token === "" && endsWithOperand(before)) insert = "×0.";
        else if (token === "") insert = "0.";
      } else {
        const token = trailingNumber(before);
        if (token === "0") {
          if (text === "0") return ignore();
          before = before.slice(0, -1); // "0" followed by a digit replaces the zero: 05 -> 5
        } else if (token === "" && endsWithOperand(before)) {
          insert = `×${text}`;
        }
      }
      break;
    }
    case "op": {
      const isMinus = text === "−";
      const startsEmpty = before.trim() === "" || /\($/.test(before.trimEnd());
      if (startsEmpty) {
        if (!isMinus) return ignore();
        break;
      }
      if (text.trim() === "mod") {
        if (/[+−×÷^]\s*$/.test(before)) return ignore();
        break;
      }
      const prevChar = before.trimEnd().slice(-1);
      if (BINARY_OPS.includes(prevChar)) {
        const beforePrev = before.trimEnd().slice(0, -1).trimEnd().slice(-1);
        const prevIsUnary = beforePrev === "" || BINARY_OPS.includes(beforePrev) || beforePrev === "(";
        if (isMinus && "×÷^".includes(prevChar)) break; // 5×-3: a unary minus after a multiplication sign
        if (prevIsUnary) return ignore();
        before = before.trimEnd().slice(0, -1); // replace the previous operator
      }
      break;
    }
    case "postfix":
      if (!/[0-9.)!%²³πτφ]$/.test(before) && !endsWithOperand(before)) return ignore();
      break;
    case "const":
    case "func":
    case "open":
      if ((/^\d/.test(text) || text === "e") && /[0-9.]$/.test(before)) insert = `×${text}`;
      break;
    case "value": {
      const negative = text.startsWith("−");
      if (before.trim() !== "" && !/\($/.test(before)) {
        if (endsWithValue(before)) insert = negative ? `×(${text})` : `×${text}`;
        else if (negative && !/[×÷^]$/.test(before)) insert = `(${text})`;
      }
      break;
    }
    case "close":
      if (openBrackets(before) === 0 || /[(+−×÷^,\s]$/.test(before)) return ignore();
      break;
    case "comma":
      if (openBrackets(before) === 0 || !/[0-9.)!%²³πτφ]$/.test(before)) return ignore();
      break;
  }

  const next = before + insert + after;
  if (next.length > MAX_EXPRESSION_LENGTH) return ignore();
  return done(next, before.length + insert.length);
}

/** Natively typed or pasted text. `caret` is the caret position in `value`. */
export function applyTyped(state: CalcState, value: string, caret: number, variant: Variant): CalcState {
  let next = sanitizeInput(value, variant);
  let nextCaret = sanitizeInput(value.slice(0, caret), variant).length;
  if (state.fresh && value.length > state.expr.length && value.startsWith(state.expr)) {
    // Something was added after a finished result: an operator continues it, anything else starts over.
    const added = sanitizeInput(value.slice(state.expr.length), variant);
    if (added && !CONTINUES_RESULT.includes(added[0])) {
      next = added;
      nextCaret = added.length;
    }
  }
  return done(next, nextCaret);
}

/** Backspace: deletes the selection, a whole function name such as "sin(", or one character. */
export function backspace(state: CalcState, selection?: { start: number; end: number }): CalcState {
  let start = selection?.start ?? state.start;
  let end = selection?.end ?? state.end;
  if (state.fresh) start = end = state.expr.length;
  start = clamp(start, 0, state.expr.length);
  end = clamp(end, start, state.expr.length);
  if (start !== end) return done(state.expr.slice(0, start) + state.expr.slice(end), start);
  if (start === 0) return state.fresh ? done(state.expr, 0) : { ...state, error: null };
  const before = state.expr.slice(0, start);
  const token = / mod $/.exec(before) ?? /(?:[A-Za-z][A-Za-z0-9_]*|[√∛])\($/.exec(before);
  const cut = token ? token[0].length : 1;
  return done(before.slice(0, start - cut) + state.expr.slice(start), start - cut);
}

/** The matching ")" for the "(" at `open`, or -1. */
function matchingBracket(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

const NUM = "(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+−-]?\\d+)?";

/** The ± key: flips the sign of the last number, or of the whole expression when it ends in a bracket or constant. */
export function toggleSign(expr: string): string {
  const t = expr.trimEnd();
  if (!t) return "−";
  if (t === "−") return "";
  if (t.startsWith("−(") && matchingBracket(t, 1) === t.length - 1) return t.slice(2, -1);
  const wrapped = new RegExp(`\\(−(${NUM})\\)$`, "i").exec(t);
  if (wrapped) return t.slice(0, wrapped.index) + wrapped[1];
  const last = new RegExp(`(${NUM})$`, "i").exec(t);
  if (last && !/[A-Za-z_]$/.test(t.slice(0, last.index))) {
    const n = last[1];
    const before = t.slice(0, last.index);
    if (before === "") return `−${n}`;
    if (before === "−") return n;
    if (before.endsWith("(−")) return before.slice(0, -1) + n;
    if (before.endsWith("(")) return `${before}−${n}`;
    if (/[×÷^]−$/.test(before)) return before.slice(0, -1) + n;
    if (/[×÷^]$/.test(before)) return `${before}−${n}`;
    return `${before}(−${n})`;
  }
  if (t.startsWith("(") && matchingBracket(t, 0) === t.length - 1) return `−${t}`;
  return `−(${t})`;
}

export function applyNegate(state: CalcState): CalcState {
  const expr = toggleSign(state.expr);
  return { ...state, expr, start: expr.length, end: expr.length, prev: "", error: null };
}

export function applyClear(): CalcState {
  return INITIAL_STATE;
}

/** Put a stored expression (for example from the history) into the editor. */
export function applyLoad(expr: string): CalcState {
  return done(expr, expr.length);
}

/** Show a finished result. The next digit starts over; an operator continues from it. */
export function applyResult(expr: string, result: string): CalcState {
  const shown = prettyMinus(result);
  return { expr: shown, start: shown.length, end: shown.length, fresh: true, prev: `${expr.trim()} =`, error: null };
}

export function applyError(state: CalcState, message: string): CalcState {
  return { ...state, error: message };
}

export type CalcAction =
  | { type: "insert"; text: string; kind: KeyKind; selection?: { start: number; end: number } }
  | { type: "typed"; value: string; caret: number; variant: Variant }
  | { type: "backspace"; selection?: { start: number; end: number } }
  | { type: "clear" }
  | { type: "negate" }
  | { type: "load"; expr: string }
  | { type: "result"; expr: string; result: string }
  | { type: "error"; message: string };

export function calcReducer(state: CalcState, action: CalcAction): CalcState {
  switch (action.type) {
    case "insert":
      return insertKey(state, action.text, action.kind, action.selection);
    case "typed":
      return applyTyped(state, action.value, action.caret, action.variant);
    case "backspace":
      return backspace(state, action.selection);
    case "clear":
      return applyClear();
    case "negate":
      return applyNegate(state);
    case "load":
      return applyLoad(action.expr);
    case "result":
      return applyResult(action.expr, action.result);
    case "error":
      return applyError(state, action.message);
  }
}

/** New memory value after MS (store), M+ (add) or M− (subtract) with the current number. */
export function applyMemory(memory: number | null, op: "ms" | "mplus" | "mminus", value: number): number {
  if (op === "ms") return value;
  const base = memory ?? 0;
  return roundSignificant(op === "mplus" ? base + value : base - value);
}
