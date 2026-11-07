import { test } from "node:test";
import assert from "node:assert/strict";
import { INITIAL_STATE, applyResult, insertKey, type CalcState, type KeyKind } from "@/features/calculator/_shared/calculator-p0-1/calc-state";
import { evaluate, formatResult } from "@/features/calculator/_shared/calculator-p0-1/expression";

/** Tap keys on the Basic Calculator keypad, pressing "=" where listed, and return the resulting state. */
function keypad(keys: string[], from: CalcState = INITIAL_STATE): CalcState {
  const kind = (k: string): KeyKind => (/^[0-9.]$/.test(k) ? "digit" : k === "%" ? "postfix" : "op");
  let s = from;
  for (const k of keys) {
    if (k === "=") {
      const r = evaluate(s.expr);
      assert.ok(r.ok, `"${s.expr}" should evaluate`);
      if (r.ok) s = applyResult(s.expr, formatResult(r.value));
    } else {
      s = insertKey(s, k, kind(k), { start: s.expr.length, end: s.expr.length });
    }
  }
  return s;
}

const display = (keys: string[]) => keypad(keys).expr;

test("everyday arithmetic gives the answers you get on paper", () => {
  // All values worked out by hand.
  assert.equal(display([..."12.5", "+", ..."7.25", "="]), "19.75");
  assert.equal(display([..."100", "÷", "8", "="]), "12.5");
  assert.equal(display(["7", "÷", "3", "="]), "2.33333333333");
  assert.equal(display([..."123456789", "×", "9", "="]), "1111111101");
  assert.equal(display([..."999999999999", "+", "1", "="]), "1000000000000");
  assert.equal(display(["3", "−", "8", "="]), "−5");
});

test("multiplication and division happen before addition and subtraction", () => {
  assert.equal(display(["2", "+", "3", "×", "4", "="]), "14");
  assert.equal(display([..."10", "−", "6", "÷", "3", "="]), "8");
  assert.equal(display([..."20", "÷", "4", "×", "5", "="]), "25");
});

test("decimal sums are not spoiled by binary rounding", () => {
  assert.equal(display(["0", ".", "1", "+", "0", ".", "2", "="]), "0.3");
  assert.equal(display([..."1.1", "×", ..."1.1", "="]), "1.21");
  assert.equal(display([..."0.7", "+", ..."0.1", "="]), "0.8");
  assert.equal(display(["2", "÷", "3", "×", "3", "="]), "2");
});

test("percent: bills, discounts and plain percentages", () => {
  assert.equal(display([..."48.5", "+", ..."18", "%", "="]), "57.23"); // 48.50 + 8.73 tip
  assert.equal(display([..."1250", "−", ..."15", "%", "="]), "1062.5"); // 1250 - 187.50
  assert.equal(display([..."200", "×", ..."10", "%", "="]), "20");
  assert.equal(display([..."50", "%", "="]), "0.5");
  assert.equal(display([..."80", "÷", ..."20", "%", "="]), "400");
});

test("continuing after equals uses the result", () => {
  const first = keypad(["5", "+", "3", "="]);
  assert.equal(first.expr, "8");
  const second = keypad(["×", "2", "="], first);
  assert.equal(second.expr, "16");
  const fresh = keypad(["9", "−", "4", "="], second);
  assert.equal(fresh.expr, "5");
});

test("dividing by zero is reported, not shown as Infinity", () => {
  const r = evaluate("1÷0");
  assert.equal(r.ok, false);
  assert.equal(r.ok ? "" : r.error, "Cannot divide by zero.");
});

test("very large and very small results switch to scientific notation", () => {
  assert.equal(display([..."1000000000", "×", ..."1000000000", "×", ..."1000000", "="]), "1e+24");
  assert.equal(display(["1", "÷", ..."1000000", "="]), "0.000001");
});
