/**
 * Safe math expression engine shared by the Basic and Scientific calculators.
 *
 * A hand-written tokenizer, recursive-descent parser and evaluator. It never uses
 * eval(), new Function() or any other way of running text as code: the input is
 * turned into a small tree of numbers, operators and whitelisted functions.
 *
 * Grammar (lowest to highest precedence):
 *   additive  := term (("+" | "-") term)*
 *   term      := unary (("*" | "/" | "mod" | implicit multiplication) unary)*
 *   unary     := ("-" | "+") unary | power
 *   power     := postfix ("^" unary)?          right-associative, so 2^3^2 = 2^9
 *   postfix   := primary ("!" | "%" | "²" | "³")*
 *   primary   := number | constant | name "(" args ")" | "(" additive ")" | "√" postfix
 *
 * Details that matter to users:
 *  - "-2^2" is -4 (power binds tighter than unary minus) and "2^-2" is 0.25.
 *  - "%" works like a phone calculator: "200 + 10%" is 220, "200 * 10%" is 20, "50%" is 0.5.
 *  - Implicit multiplication works before "(", names and "√": "2π", "3(4+5)", "2sin(30)".
 *  - Missing closing parentheses at the end are closed automatically: "sin(30" works.
 *  - Results are rounded to 12 significant digits so 0.1 + 0.2 shows 0.3.
 */

export type AngleMode = "deg" | "rad";

export interface EvalOptions {
  /** How sin, cos, tan and their inverses read and return angles. Default "deg". */
  angle?: AngleMode;
  /** Phone-style percent ("200 + 10%" = 220). When false, "%" always divides by 100. Default true. */
  relativePercent?: boolean;
}

export type EvalResult = { ok: true; value: number } | { ok: false; error: string };

/** An input problem with a message that is safe to show to the user. */
export class CalcError extends Error {}

export const MAX_EXPRESSION_LENGTH = 1000;
/** Results are rounded to this many significant digits. */
export const DISPLAY_DIGITS = 12;

// ───────────────────────────── tokenizer ─────────────────────────────

type OpSymbol = "+" | "-" | "*" | "/" | "^" | "!" | "%" | "pow2" | "pow3" | "sqrt" | "cbrt";

type Token =
  | { k: "num"; v: number; text: string }
  | { k: "id"; name: string }
  | { k: "op"; op: OpSymbol }
  | { k: "lp" }
  | { k: "rp" }
  | { k: "comma" }
  | { k: "end" };

const NUMBER_RE = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+\-−]?\d+)?/;
const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*/;

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      const m = NUMBER_RE.exec(src.slice(i));
      if (!m) throw new CalcError(`Unexpected "${ch}". Decimal numbers look like 3.14 or .5.`);
      out.push({ k: "num", v: Number(m[0].replace("−", "-")), text: m[0] });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      const m = IDENT_RE.exec(src.slice(i));
      const name = (m ? m[0] : ch).toLowerCase();
      out.push({ k: "id", name });
      i += m ? m[0].length : 1;
      continue;
    }
    i++;
    switch (ch) {
      case "+":
        out.push({ k: "op", op: "+" });
        break;
      case "-":
      case "−":
      case "–":
      case "—":
        out.push({ k: "op", op: "-" });
        break;
      case "*":
        if (src[i] === "*") {
          i++;
          out.push({ k: "op", op: "^" });
        } else out.push({ k: "op", op: "*" });
        break;
      case "×":
      case "·":
      case "⋅":
      case "∙":
      case "✕":
        out.push({ k: "op", op: "*" });
        break;
      case "/":
      case "÷":
      case "∕":
        out.push({ k: "op", op: "/" });
        break;
      case "^":
        out.push({ k: "op", op: "^" });
        break;
      case "!":
        out.push({ k: "op", op: "!" });
        break;
      case "%":
        out.push({ k: "op", op: "%" });
        break;
      case "²":
        out.push({ k: "op", op: "pow2" });
        break;
      case "³":
        out.push({ k: "op", op: "pow3" });
        break;
      case "√":
        out.push({ k: "op", op: "sqrt" });
        break;
      case "∛":
        out.push({ k: "op", op: "cbrt" });
        break;
      case "π":
        out.push({ k: "id", name: "pi" });
        break;
      case "τ":
        out.push({ k: "id", name: "tau" });
        break;
      case "φ":
        out.push({ k: "id", name: "phi" });
        break;
      case "(":
        out.push({ k: "lp" });
        break;
      case ")":
        out.push({ k: "rp" });
        break;
      case ",":
        out.push({ k: "comma" });
        break;
      default:
        throw new CalcError(`Unexpected character "${ch}".`);
    }
  }
  out.push({ k: "end" });
  return out;
}

// ───────────────────────────── parser ─────────────────────────────

type Node =
  | { t: "num"; v: number }
  | { t: "neg"; a: Node }
  | { t: "bin"; op: "+" | "-" | "*" | "/" | "^" | "mod"; a: Node; b: Node }
  | { t: "pct"; a: Node }
  | { t: "fact"; a: Node }
  | { t: "call"; name: string; args: Node[] };

const CONSTANTS = new Map<string, number>([
  ["pi", Math.PI],
  ["e", Math.E],
  ["tau", 2 * Math.PI],
  ["phi", (1 + Math.sqrt(5)) / 2],
]);

function describe(t: Token): string {
  switch (t.k) {
    case "num":
      return `number ${t.text}`;
    case "id":
      return `"${t.name}"`;
    case "op":
      return `"${{ "+": "+", "-": "−", "*": "×", "/": "÷", "^": "^", "!": "!", "%": "%", pow2: "²", pow3: "³", sqrt: "√", cbrt: "∛" }[t.op]}"`;
    case "lp":
      return `"("`;
    case "rp":
      return `")"`;
    case "comma":
      return `","`;
    case "end":
      return "the end of the expression";
  }
}

function parse(tokens: Token[]): Node {
  let i = 0;
  const peek = (): Token => tokens[i];
  const take = (): Token => tokens[i++];
  const opOf = (t: Token): OpSymbol | null => (t.k === "op" ? t.op : null);

  function unexpected(t: Token): never {
    if (t.k === "end") throw new CalcError("The expression is incomplete. It looks like a number or closing bracket is missing at the end.");
    if (t.k === "rp") throw new CalcError('Unexpected ")". There is no matching "(".');
    if (t.k === "comma") throw new CalcError('A comma only separates the values of a function, as in nCr(5,2). Leave thousands separators out of numbers: write 1234, not 1,234.');
    throw new CalcError(`Unexpected ${describe(t)}.`);
  }

  /** Accept ")" or, at the very end of the input, close the bracket automatically. */
  function closeBracket(): void {
    const t = peek();
    if (t.k === "rp") {
      i++;
      return;
    }
    if (t.k === "end") return;
    unexpected(t);
  }

  function parseAdditive(): Node {
    let left = parseTerm();
    for (;;) {
      const o = opOf(peek());
      if (o === "+" || o === "-") {
        i++;
        const right = parseTerm();
        left = { t: "bin", op: o, a: left, b: right };
      } else return left;
    }
  }

  function startsOperand(t: Token): boolean {
    const o = opOf(t);
    return t.k === "lp" || (t.k === "id" && t.name !== "mod") || o === "sqrt" || o === "cbrt";
  }

  function parseTerm(): Node {
    let left = parseUnary();
    for (;;) {
      const t = peek();
      const o = opOf(t);
      if (o === "*" || o === "/") {
        i++;
        left = { t: "bin", op: o, a: left, b: parseUnary() };
      } else if (t.k === "id" && t.name === "mod") {
        i++;
        left = { t: "bin", op: "mod", a: left, b: parseUnary() };
      } else if (startsOperand(t)) {
        // Implicit multiplication: 2π, 3(4+5), (1+2)(3+4), 2sin(30)
        left = { t: "bin", op: "*", a: left, b: parseUnary() };
      } else return left;
    }
  }

  function parseUnary(): Node {
    const o = opOf(peek());
    if (o === "-") {
      i++;
      return { t: "neg", a: parseUnary() };
    }
    if (o === "+") {
      i++;
      return parseUnary();
    }
    return parsePower();
  }

  function parsePower(): Node {
    const base = parsePostfix();
    if (opOf(peek()) === "^") {
      i++;
      return { t: "bin", op: "^", a: base, b: parseUnary() };
    }
    return base;
  }

  function parsePostfix(): Node {
    let node = parsePrimary();
    for (;;) {
      const o = opOf(peek());
      if (o === "!") {
        i++;
        node = { t: "fact", a: node };
      } else if (o === "%") {
        i++;
        node = { t: "pct", a: node };
      } else if (o === "pow2") {
        i++;
        node = { t: "bin", op: "^", a: node, b: { t: "num", v: 2 } };
      } else if (o === "pow3") {
        i++;
        node = { t: "bin", op: "^", a: node, b: { t: "num", v: 3 } };
      } else return node;
    }
  }

  function parseArgs(name: string): Node[] {
    const args: Node[] = [];
    if (peek().k === "rp") {
      i++;
      return args;
    }
    if (peek().k === "end") return args;
    for (;;) {
      args.push(parseAdditive());
      if (peek().k === "comma") {
        i++;
        continue;
      }
      break;
    }
    closeBracket();
    if (args.length > 64) throw new CalcError(`"${name}" has too many values.`);
    return args;
  }

  function parsePrimary(): Node {
    const t = take();
    switch (t.k) {
      case "num":
        return { t: "num", v: t.v };
      case "lp": {
        if (peek().k === "rp") throw new CalcError("There is nothing between the brackets.");
        const inner = parseAdditive();
        closeBracket();
        return inner;
      }
      case "op":
        if (t.op === "sqrt" || t.op === "cbrt") {
          return { t: "call", name: t.op === "sqrt" ? "sqrt" : "cbrt", args: [parsePostfix()] };
        }
        return unexpected(t);
      case "id": {
        const constant = CONSTANTS.get(t.name);
        if (constant !== undefined) return { t: "num", v: constant };
        const spec = FUNCTIONS.get(t.name);
        if (spec) {
          if (peek().k !== "lp") throw new CalcError(`"${t.name}" needs its value in brackets, for example ${spec.example}.`);
          i++;
          const args = parseArgs(t.name);
          if (args.length < spec.min || args.length > spec.max) {
            throw new CalcError(`"${t.name}" takes ${spec.min === spec.max ? spec.min : `${spec.min} to ${spec.max}`} value${spec.max === 1 ? "" : "s"}, for example ${spec.example}.`);
          }
          return { t: "call", name: t.name, args };
        }
        const m = /^([a-z]+)\d+$/.exec(t.name);
        if (m && FUNCTIONS.has(m[1])) throw new CalcError(`Put the value in brackets: write ${m[1]}(…) instead of "${t.name}".`);
        throw new CalcError(`Unknown name "${t.name}". Try pi, e, sin, cos, tan, log, ln or sqrt.`);
      }
      default:
        return unexpected(t);
    }
  }

  const tree = parseAdditive();
  const rest = peek();
  if (rest.k !== "end") unexpected(rest);
  return tree;
}

// ───────────────────────────── evaluation ─────────────────────────────

interface Ctx {
  angle: AngleMode;
  relativePercent: boolean;
}

function fromRadians(r: number, c: Ctx): number {
  return c.angle === "deg" ? (r * 180) / Math.PI : r;
}

/** Remove the tiny error left over when π is rounded: sin(π) is 0, not 1.2e-16. */
function snapTrig(result: number, angleRad: number): number {
  if (Math.abs(angleRad) >= 0.01 && Math.abs(result) < 1e-15 * Math.max(1, Math.abs(angleRad))) return 0;
  return result;
}

function sinOf(x: number, c: Ctx): number {
  if (c.angle === "deg") {
    const m = ((x % 360) + 360) % 360;
    if (m % 180 === 0) return 0;
    if (m === 90) return 1;
    if (m === 270) return -1;
    return Math.sin((m * Math.PI) / 180);
  }
  return snapTrig(Math.sin(x), x);
}

function cosOf(x: number, c: Ctx): number {
  if (c.angle === "deg") {
    const m = ((x % 360) + 360) % 360;
    if (m === 0) return 1;
    if (m === 180) return -1;
    if (m === 90 || m === 270) return 0;
    return Math.cos((m * Math.PI) / 180);
  }
  return snapTrig(Math.cos(x), x);
}

function tanOf(x: number, c: Ctx): number {
  if (c.angle === "deg") {
    const m = ((x % 180) + 180) % 180;
    if (m === 0) return 0;
    if (m === 90) throw new CalcError("tan is undefined at this angle (90° and its odd multiples).");
    return Math.tan((m * Math.PI) / 180);
  }
  if (Math.abs(Math.cos(x)) < 1e-15) throw new CalcError("tan is undefined at this angle (π/2 and its odd multiples).");
  return snapTrig(Math.tan(x), x);
}

function need(ok: boolean, message: string): void {
  if (!ok) throw new CalcError(message);
}

function factorial(n: number): number {
  need(Number.isInteger(n) && n >= 0, "Factorial needs a whole number from 0 to 170.");
  need(n <= 170, "Factorial is too large to calculate (170! is the largest).");
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}

function checkCombinatorics(n: number, r: number): void {
  need(Number.isInteger(n) && Number.isInteger(r) && n >= 0 && r >= 0, "nCr and nPr need whole numbers that are 0 or more.");
  need(r <= n, "In nCr and nPr, r cannot be larger than n.");
}

function choose(n: number, r: number): number {
  checkCombinatorics(n, r);
  const k = Math.min(r, n - r);
  let res = 1;
  for (let i = 1; i <= k; i++) {
    res = (res * (n - k + i)) / i;
    need(Number.isFinite(res), "The result is too large to calculate.");
  }
  return res < 2 ** 53 ? Math.round(res) : res;
}

function permute(n: number, r: number): number {
  checkCombinatorics(n, r);
  let res = 1;
  for (let i = 0; i < r; i++) {
    res *= n - i;
    need(Number.isFinite(res), "The result is too large to calculate.");
  }
  return res;
}

function power(a: number, b: number): number {
  need(!(a === 0 && b === 0), "0 to the power 0 is undefined.");
  need(!(a === 0 && b < 0), "Cannot divide by zero.");
  const r = Math.pow(a, b);
  need(!Number.isNaN(r), "A negative number has no real fractional power. Use cbrt(x) or root(x, n) for odd roots.");
  return r;
}

function floorMod(a: number, b: number): number {
  need(b !== 0, "Cannot divide by zero.");
  return a - b * Math.floor(a / b);
}

function roundHalfAway(x: number, digits = 0): number {
  need(Number.isInteger(digits) && digits >= 0 && digits <= 15, "round needs a whole number of decimals from 0 to 15.");
  const f = 10 ** digits;
  return (Math.sign(x) * Math.round(Math.abs(x) * f)) / f;
}

function logOf(x: number, base?: number): number {
  need(x > 0, "Logarithms are only defined for positive numbers.");
  if (base === undefined) return Math.log10(x);
  need(base > 0 && base !== 1, "A logarithm base must be positive and not 1.");
  return Math.log(x) / Math.log(base);
}

function rootOf(x: number, n: number): number {
  need(n !== 0, "A 0th root is undefined.");
  if (x >= 0) return Math.pow(x, 1 / n);
  need(Number.isInteger(n) && Math.abs(n) % 2 === 1, "An even root of a negative number is not a real number.");
  return -Math.pow(-x, 1 / n);
}

interface FnSpec {
  min: number;
  max: number;
  example: string;
  run: (a: number[], c: Ctx) => number;
}

function unary(example: string, run: (x: number, c: Ctx) => number): FnSpec {
  return { min: 1, max: 1, example, run: (a, c) => run(a[0], c) };
}

const FUNCTION_TABLE: Record<string, FnSpec> = {
  sin: unary("sin(30)", (x, c) => sinOf(x, c)),
  cos: unary("cos(60)", (x, c) => cosOf(x, c)),
  tan: unary("tan(45)", (x, c) => tanOf(x, c)),
  sec: unary("sec(60)", (x, c) => {
    const v = cosOf(x, c);
    need(v !== 0, "sec is undefined at this angle.");
    return 1 / v;
  }),
  csc: unary("csc(30)", (x, c) => {
    const v = sinOf(x, c);
    need(v !== 0, "csc is undefined at this angle.");
    return 1 / v;
  }),
  cot: unary("cot(45)", (x, c) => {
    const s = sinOf(x, c);
    need(s !== 0, "cot is undefined at this angle.");
    return cosOf(x, c) / s;
  }),
  asin: unary("asin(0.5)", (x, c) => {
    need(x >= -1 && x <= 1, "asin needs a value between -1 and 1.");
    return fromRadians(Math.asin(x), c);
  }),
  acos: unary("acos(0.5)", (x, c) => {
    need(x >= -1 && x <= 1, "acos needs a value between -1 and 1.");
    return fromRadians(Math.acos(x), c);
  }),
  atan: unary("atan(1)", (x, c) => fromRadians(Math.atan(x), c)),
  atan2: {
    min: 2,
    max: 2,
    example: "atan2(1, 1)",
    run: (a, c) => {
      need(!(a[0] === 0 && a[1] === 0), "atan2(0, 0) is undefined.");
      return fromRadians(Math.atan2(a[0], a[1]), c);
    },
  },
  sinh: unary("sinh(1)", (x) => Math.sinh(x)),
  cosh: unary("cosh(1)", (x) => Math.cosh(x)),
  tanh: unary("tanh(1)", (x) => Math.tanh(x)),
  asinh: unary("asinh(1)", (x) => Math.asinh(x)),
  acosh: unary("acosh(2)", (x) => {
    need(x >= 1, "acosh needs a value of 1 or more.");
    return Math.acosh(x);
  }),
  atanh: unary("atanh(0.5)", (x) => {
    need(x > -1 && x < 1, "atanh needs a value between -1 and 1.");
    return Math.atanh(x);
  }),
  ln: unary("ln(2)", (x) => {
    need(x > 0, "Logarithms are only defined for positive numbers.");
    return Math.log(x);
  }),
  log: { min: 1, max: 2, example: "log(1000) or log(8, 2)", run: (a) => logOf(a[0], a[1]) },
  log10: unary("log10(1000)", (x) => logOf(x)),
  log2: unary("log2(8)", (x) => {
    need(x > 0, "Logarithms are only defined for positive numbers.");
    return Math.log2(x);
  }),
  exp: unary("exp(1)", (x) => Math.exp(x)),
  sqrt: unary("sqrt(16)", (x) => {
    need(x >= 0, "The square root of a negative number is not a real number.");
    return Math.sqrt(x);
  }),
  cbrt: unary("cbrt(27)", (x) => Math.cbrt(x)),
  root: { min: 2, max: 2, example: "root(27, 3)", run: (a) => rootOf(a[0], a[1]) },
  pow: { min: 2, max: 2, example: "pow(2, 10)", run: (a) => power(a[0], a[1]) },
  abs: unary("abs(-5)", (x) => Math.abs(x)),
  floor: unary("floor(2.7)", (x) => Math.floor(x)),
  ceil: unary("ceil(2.1)", (x) => Math.ceil(x)),
  trunc: unary("trunc(-2.7)", (x) => Math.trunc(x)),
  round: { min: 1, max: 2, example: "round(2.567, 2)", run: (a) => roundHalfAway(a[0], a[1] ?? 0) },
  sign: unary("sign(-3)", (x) => Math.sign(x)),
  fact: unary("fact(5)", (x) => factorial(x)),
  ncr: { min: 2, max: 2, example: "nCr(5, 2)", run: (a) => choose(a[0], a[1]) },
  npr: { min: 2, max: 2, example: "nPr(5, 2)", run: (a) => permute(a[0], a[1]) },
  mod: { min: 2, max: 2, example: "mod(10, 3)", run: (a) => floorMod(a[0], a[1]) },
  min: { min: 1, max: 64, example: "min(3, 1, 2)", run: (a) => Math.min(...a) },
  max: { min: 1, max: 64, example: "max(3, 1, 2)", run: (a) => Math.max(...a) },
};

const FUNCTIONS = new Map<string, FnSpec>(Object.entries(FUNCTION_TABLE));
const ALIASES: Record<string, string> = { arcsin: "asin", arccos: "acos", arctan: "atan", arsinh: "asinh", arcosh: "acosh", artanh: "atanh", factorial: "fact", lg: "log10" };
for (const [alias, target] of Object.entries(ALIASES)) FUNCTIONS.set(alias, FUNCTIONS.get(target) as FnSpec);

/** Names of all functions the parser understands (for hints and tests). */
export const FUNCTION_NAMES: string[] = Array.from(FUNCTIONS.keys()).sort();

function evalNode(n: Node, c: Ctx): number {
  switch (n.t) {
    case "num":
      return n.v;
    case "neg":
      return -evalNode(n.a, c);
    case "pct":
      return evalNode(n.a, c) / 100;
    case "fact":
      return factorial(evalNode(n.a, c));
    case "call": {
      const spec = FUNCTIONS.get(n.name);
      if (!spec) throw new CalcError(`Unknown function "${n.name}".`);
      return spec.run(
        n.args.map((a) => evalNode(a, c)),
        c,
      );
    }
    case "bin": {
      if ((n.op === "+" || n.op === "-") && c.relativePercent && n.b.t === "pct") {
        // "200 + 10%" means 200 plus 10% of 200.
        const base = evalNode(n.a, c);
        const part = (base * evalNode(n.b.a, c)) / 100;
        return n.op === "+" ? base + part : base - part;
      }
      const a = evalNode(n.a, c);
      const b = evalNode(n.b, c);
      switch (n.op) {
        case "+":
          return a + b;
        case "-":
          return a - b;
        case "*":
          return a * b;
        case "/":
          need(b !== 0, "Cannot divide by zero.");
          return a / b;
        case "^":
          return power(a, b);
        case "mod":
          return floorMod(a, b);
      }
    }
  }
}

/** Rounds away binary floating-point noise: 0.30000000000000004 becomes 0.3. Safe integers are kept exact. */
export function roundSignificant(value: number, digits = DISPLAY_DIGITS): number {
  if (!Number.isFinite(value)) return value;
  if (value === 0) return 0;
  if (Number.isInteger(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER) return value;
  return Number(value.toPrecision(digits));
}

/**
 * Evaluates an expression. Never throws: problems come back as `{ ok: false, error }`
 * with a message written for the person typing.
 */
export function evaluate(input: string, options: EvalOptions = {}): EvalResult {
  try {
    const src = input.trim().replace(/=+$/, "").trim();
    if (!src) throw new CalcError("Enter an expression to calculate.");
    if (src.length > MAX_EXPRESSION_LENGTH) throw new CalcError(`That expression is too long (the limit is ${MAX_EXPRESSION_LENGTH} characters).`);
    const ctx: Ctx = { angle: options.angle ?? "deg", relativePercent: options.relativePercent ?? true };
    const raw = evalNode(parse(tokenize(src)), ctx);
    if (Number.isNaN(raw)) throw new CalcError("The result is undefined.");
    if (!Number.isFinite(raw)) throw new CalcError("The result is too large to calculate.");
    return { ok: true, value: roundSignificant(raw) };
  } catch (e) {
    if (e instanceof CalcError) return { ok: false, error: e.message };
    if (e instanceof RangeError) return { ok: false, error: "That expression is nested too deeply to calculate." };
    return { ok: false, error: "That expression could not be calculated." };
  }
}

// ───────────────────────────── formatting ─────────────────────────────

export interface FormatOptions {
  /** Significant digits to keep. Default 12. */
  digits?: number;
  /** Add thousands separators to the integer part. */
  group?: boolean;
}

/**
 * Turns a result into text. Whole numbers keep every digit up to 1e15; other numbers are
 * rounded to 12 significant digits; very large or very small values use e-notation.
 * The text can be read back by `evaluate`.
 */
export function formatResult(value: number, { digits = DISPLAY_DIGITS, group = false }: FormatOptions = {}): string {
  if (Number.isNaN(value)) return "NaN";
  if (!Number.isFinite(value)) return value > 0 ? "Infinity" : "-Infinity";
  const v = roundSignificant(value, digits);
  if (v === 0) return "0";
  const abs = Math.abs(v);
  // A non-integer with more than `digits` integer digits would print rounded zeros that look exact, so use e-notation.
  if (abs >= 1e15 || abs < 1e-9 || (abs >= 10 ** digits && !Number.isInteger(value))) {
    const [mantissa, exponent] = v.toExponential(digits - 1).split("e");
    const trimmed = mantissa.includes(".") ? mantissa.replace(/0+$/, "").replace(/\.$/, "") : mantissa;
    return `${trimmed}e${exponent}`;
  }
  let text: string;
  if (Number.isInteger(v)) {
    text = String(v);
  } else {
    const decimals = Math.min(20, Math.max(0, digits - 1 - Math.floor(Math.log10(abs))));
    text = v.toFixed(decimals);
    if (text.includes(".")) text = text.replace(/0+$/, "").replace(/\.$/, "");
  }
  if (group) text = text.replace(/^(-?)(\d+)/, (_m, sign: string, int: string) => sign + int.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
  return text;
}
