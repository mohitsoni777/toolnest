import { test } from "node:test";
import assert from "node:assert/strict";
import {
  INITIAL_STATE,
  applyMemory,
  applyResult,
  applyTyped,
  backspace,
  closeBrackets,
  calcReducer,
  insertKey,
  sanitizeInput,
  toggleSign,
  type CalcState,
  type KeyKind,
} from "./calc-state";
import { evaluate, formatResult } from "./expression";

type Key = [text: string, kind: KeyKind];
const digit = (t: string): Key => [t, "digit"];
const op = (t: string): Key => [t, "op"];

/** Press a sequence of keys, always at the end of the expression, like a person tapping the keypad. */
function press(keys: Key[], from: CalcState = INITIAL_STATE): CalcState {
  let s = from;
  for (const [text, kind] of keys) {
    s = insertKey(s, text, kind, { start: s.expr.length, end: s.expr.length });
  }
  return s;
}

function digits(text: string): Key[] {
  return [...text].map((c) => digit(c));
}

/** What pressing "=" does in the component. */
function equals(s: CalcState): CalcState {
  const r = evaluate(s.expr);
  assert.ok(r.ok, "expression should evaluate");
  return r.ok ? applyResult(s.expr, formatResult(r.value)) : s;
}

test("typing digits and operators builds the expression", () => {
  const s = press([...digits("12"), op("+"), digit("3"), op("×"), digit("4")]);
  assert.equal(s.expr, "12+3×4");
  assert.equal(equals(s).expr, "24");
});

test("no leading zeros and only one decimal point per number", () => {
  assert.equal(press(digits("007")).expr, "7");
  assert.equal(press(digits("000")).expr, "0");
  assert.equal(press([digit("."), digit("5")]).expr, "0.5");
  assert.equal(press(digits("1.2.3")).expr, "1.23");
  assert.equal(press([...digits("0."), digit("0"), digit("5")]).expr, "0.05");
  assert.equal(press([...digits("1.5"), op("+"), digit("."), digit("2")]).expr, "1.5+0.2");
});

test("an operator replaces the previous operator instead of stacking", () => {
  assert.equal(press([digit("5"), op("+"), op("×")]).expr, "5×");
  assert.equal(press([digit("5"), op("×"), op("−")]).expr, "5×−"); // unary minus is allowed after ×
  assert.equal(press([digit("5"), op("×"), op("−"), op("+")]).expr, "5×−"); // but nothing stacks on top of it
  assert.equal(press([digit("5"), op("+"), op("−")]).expr, "5−");
  assert.equal(press([op("×"), digit("5")]).expr, "5"); // a leading × is ignored
  assert.equal(press([op("−"), digit("5")]).expr, "−5"); // a leading minus is a sign
});

test("brackets are kept balanced and multiplied implicitly", () => {
  assert.equal(press([[")", "close"]]).expr, "");
  const s = press([["(", "open"], digit("2"), op("+"), digit("3"), [")", "close"], digit("4")]);
  assert.equal(s.expr, "(2+3)×4"); // a digit after ")" gets an explicit ×
  assert.equal(equals(s).expr, "20");
  assert.equal(press([["(", "open"], [")", "close"]]).expr, "("); // no empty brackets
});

test("constants and digits next to each other get a multiplication sign", () => {
  assert.equal(press([["π", "const"], digit("2")]).expr, "π×2");
  assert.equal(press([digit("5"), ["e", "const"], digit("3")]).expr, "5×e×3"); // never read as 5e3
  assert.equal(press([digit("2"), ["π", "const"]]).expr, "2π");
  assert.equal(press([digit("5"), ["10^(", "func"]]).expr, "5×10^(");
});

test("postfix keys need something to apply to", () => {
  assert.equal(press([["!", "postfix"]]).expr, "");
  assert.equal(press([digit("5"), ["!", "postfix"]]).expr, "5!");
  assert.equal(press([digit("9"), ["^2", "postfix"]]).expr, "9^2");
  assert.equal(press([op("+"), ["%", "postfix"]]).expr, "");
});

test("the percent key follows phone-calculator rules", () => {
  const s = press([...digits("200"), op("+"), ...digits("10"), ["%", "postfix"]]);
  assert.equal(s.expr, "200+10%");
  assert.equal(equals(s).expr, "220");
});

test("after =, a digit starts over and an operator continues from the result", () => {
  const done = equals(press([...digits("6"), op("×"), digit("7")]));
  assert.equal(done.expr, "42");
  assert.equal(done.prev, "6×7 =");
  assert.equal(done.fresh, true);

  const more = press([op("+"), digit("8")], done);
  assert.equal(more.expr, "42+8");
  assert.equal(more.prev, "");

  const again = press([digit("9")], done);
  assert.equal(again.expr, "9");

  assert.equal(press([["sin(", "func"]], done).expr, "sin(");
  assert.equal(press([["%", "postfix"]], done).expr, "42%");
});

test("a negative result is shown with a proper minus and can be continued", () => {
  const done = equals(press([digit("3"), op("−"), digit("8")]));
  assert.equal(done.expr, "−5");
  const next = press([op("×"), digit("2")], done);
  assert.equal(next.expr, "−5×2");
  assert.equal(equals(next).expr, "−10");
});

test("ignored keys after = leave the result alone", () => {
  const done = equals(press([digit("5"), op("+"), digit("5")]));
  const s = press([[")", "close"]], done);
  assert.equal(s.expr, "10");
  assert.equal(s.fresh, true);
});

test("inserting in the middle of an expression uses the selection", () => {
  let s = press([...digits("15")]);
  s = insertKey(s, "0", "digit", { start: 1, end: 1 });
  assert.equal(s.expr, "105");
  assert.equal(s.start, 2);
  // Replace a selection
  const t = insertKey(press([...digits("123")]), "9", "digit", { start: 1, end: 3 });
  assert.equal(t.expr, "19");
});

test("value insertion (memory recall, history results) brackets negatives", () => {
  assert.equal(insertKey(INITIAL_STATE, "−12.5", "value").expr, "−12.5");
  assert.equal(press([digit("5"), op("+")]).expr, "5+");
  const plus = insertKey(press([digit("5"), op("+")]), "−12.5", "value", { start: 2, end: 2 });
  assert.equal(plus.expr, "5+(−12.5)");
  const times = insertKey(press([digit("5"), op("×")]), "−12.5", "value", { start: 2, end: 2 });
  assert.equal(times.expr, "5×−12.5");
  const after = insertKey(press([digit("5")]), "3", "value", { start: 1, end: 1 });
  assert.equal(after.expr, "5×3");
});

test("typing on a physical keyboard is normalized", () => {
  assert.equal(sanitizeInput("2*3/4-1", "basic"), "2×3÷4−1");
  assert.equal(sanitizeInput("2**3", "scientific"), "2^3");
  assert.equal(sanitizeInput("12abc+3", "basic"), "12+3");
  assert.equal(sanitizeInput("1,234 + 5", "basic"), "1234 + 5");
  assert.equal(sanitizeInput("sin(30)=", "scientific"), "sin(30)");
  assert.equal(sanitizeInput("2x3", "basic"), "2×3");
  assert.equal(sanitizeInput("nCr(5,2)", "scientific"), "nCr(5,2)");
  assert.equal(sanitizeInput("alert('x')", "scientific"), "alert(x)");

  const s = applyTyped(INITIAL_STATE, "2*3", 3, "basic");
  assert.equal(s.expr, "2×3");
  assert.equal(s.start, 3);
});

test("typing over a finished result starts a new calculation, an operator continues it", () => {
  const done = equals(press([digit("6"), op("×"), digit("7")]));
  const typedDigit = applyTyped(done, "427", 3, "basic");
  assert.equal(typedDigit.expr, "7");
  const typedOp = applyTyped(done, "42+", 3, "basic");
  assert.equal(typedOp.expr, "42+");
  assert.equal(typedOp.fresh, false);
  assert.equal(typedOp.prev, "");
});

test("backspace removes a selection, a character, or a whole function name", () => {
  assert.equal(backspace(press(digits("123"))).expr, "12");
  assert.equal(backspace(press([["sin(", "func"]])).expr, "");
  assert.equal(backspace(press([digit("2"), ["asin(", "func"]])).expr, "2");
  assert.equal(backspace(press([digit("2"), ["√(", "func"]])).expr, "2");
  assert.equal(backspace(press([digit("2"), [" mod ", "op"]])).expr, "2");
  assert.equal(backspace(press(digits("123")), { start: 0, end: 3 }).expr, "");
  assert.equal(backspace(INITIAL_STATE).expr, "");
  // After =, backspace edits the result
  const done = equals(press([digit("6"), op("×"), digit("7")]));
  const edited = backspace(done);
  assert.equal(edited.expr, "4");
  assert.equal(edited.fresh, false);
});

test("the plus/minus key flips the sign of the last number", () => {
  assert.equal(toggleSign(""), "−");
  assert.equal(toggleSign("5"), "−5");
  assert.equal(toggleSign("−5"), "5");
  assert.equal(toggleSign("5+3"), "5+(−3)");
  assert.equal(toggleSign("5+(−3)"), "5+3");
  assert.equal(toggleSign("(5"), "(−5");
  assert.equal(toggleSign("(−5"), "(5");
  assert.equal(toggleSign("5×3"), "5×−3");
  assert.equal(toggleSign("5×−3"), "5×3");
  assert.equal(toggleSign("2.5e−3"), "−2.5e−3");
  assert.equal(toggleSign("(2+3)"), "−(2+3)");
  assert.equal(toggleSign("−(2+3)"), "2+3");
  assert.equal(toggleSign("2π"), "−(2π)");
  assert.equal(toggleSign("−"), "");
});

test("the reducer wires the actions together", () => {
  let s = calcReducer(INITIAL_STATE, { type: "insert", text: "7", kind: "digit" });
  s = calcReducer(s, { type: "insert", text: "×", kind: "op" });
  s = calcReducer(s, { type: "insert", text: "6", kind: "digit" });
  assert.equal(s.expr, "7×6");
  s = calcReducer(s, { type: "result", expr: s.expr, result: "42" });
  assert.equal(s.expr, "42");
  s = calcReducer(s, { type: "negate" });
  assert.equal(s.expr, "−42");
  s = calcReducer(s, { type: "error", message: "Oops" });
  assert.equal(s.error, "Oops");
  s = calcReducer(s, { type: "load", expr: "1+1" });
  assert.equal(s.expr, "1+1");
  assert.equal(s.error, null);
  s = calcReducer(s, { type: "clear" });
  assert.equal(s.expr, "");
});

test("memory keys store, add and subtract without floating point noise", () => {
  assert.equal(applyMemory(null, "ms", 12.5), 12.5);
  assert.equal(applyMemory(12.5, "mplus", 7.5), 20);
  assert.equal(applyMemory(null, "mplus", 3), 3);
  assert.equal(applyMemory(20, "mminus", 25), -5);
  assert.equal(applyMemory(0.1, "mplus", 0.2), 0.3);
  assert.equal(applyMemory(5, "ms", 9), 9);
});

test("missing closing brackets are added for the history", () => {
  assert.equal(closeBrackets("sin(30"), "sin(30)");
  assert.equal(closeBrackets("((2+3)*4"), "((2+3)*4)");
  assert.equal(closeBrackets("2+3"), "2+3");
  assert.equal(closeBrackets("(2+3)"), "(2+3)");
  assert.equal(closeBrackets("nCr(5,2"), "nCr(5,2)");
});
