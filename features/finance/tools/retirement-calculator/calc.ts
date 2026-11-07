import { num, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber } from "@/lib/format";
import { describeMonths, realReturnPct } from "../../_shared/finance-p0-1/math";
import { retirementPlan, yearRows } from "./logic";

export const fields: FieldDef[] = [
  { type: "number", key: "currentAge", label: "Current age", default: 30, min: 0, max: 100, suffix: "years" },
  { type: "number", key: "retireAge", label: "Retirement age", default: 60, min: 0, max: 100, suffix: "years" },
  { type: "number", key: "monthlyExpense", label: "Monthly expenses today", default: 4_000, min: 0, hint: "What you would spend each month in today's money." },
  { type: "number", key: "inflation", label: "Expected inflation", default: 3, min: 0, max: 50, step: 0.1, suffix: "% / year" },
  { type: "number", key: "planUntil", label: "Plan until age", default: 85, min: 0, max: 120, suffix: "years", hint: "How long the money must last." },
  { type: "number", key: "currentSavings", label: "Current retirement savings", default: null, min: 0, optional: true, placeholder: "0" },
  { type: "heading", key: "h-returns", label: "Expected returns" },
  { type: "number", key: "returnBefore", label: "Return before retirement", default: 7, min: 0, max: 100, step: 0.1, suffix: "% / year" },
  { type: "number", key: "returnAfter", label: "Return after retirement", default: 5, min: 0, max: 100, step: 0.1, suffix: "% / year" },
  { type: "heading", key: "h-optional", label: "Optional" },
  { type: "number", key: "otherIncome", label: "Pension or other income", default: null, min: 0, optional: true, placeholder: "0", hint: "Per month after retirement, in today's money." },
  { type: "number", key: "stepUp", label: "Yearly increase in your savings", default: null, min: 0, max: 100, optional: true, suffix: "% / year", placeholder: "0", hint: "For example a raise each year." },
  { type: "number", key: "planned", label: "Monthly amount you plan to save", default: null, min: 0, optional: true, placeholder: "0", width: "full", hint: "Fill this in to see whether your own plan is enough and how long the money would last." },
];

function ageAfter(retireAge: number, months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m === 0 ? `age ${retireAge + y}` : `age ${retireAge + y} and ${m} ${m === 1 ? "month" : "months"}`;
}

export function compute(v: Values & { currency: string }): CalcResult {
  const cur = v.currency;
  const money = (n: number) => formatCurrency(n, cur, { decimals: 0 });
  const money2 = (n: number) => formatCurrency(n, cur, { decimals: 2 });
  const plain = (n: number) => formatNumber(n, { decimals: 4 });

  const currentAge = num(v, "currentAge");
  const retireAge = num(v, "retireAge");
  const planUntil = num(v, "planUntil");
  const monthlyExpense = num(v, "monthlyExpense");
  const otherIncome = num(v, "otherIncome");
  const inflation = num(v, "inflation");
  const returnBefore = num(v, "returnBefore");
  const returnAfter = num(v, "returnAfter");
  const currentSavings = num(v, "currentSavings");
  const stepUp = num(v, "stepUp");
  const planned = num(v, "planned");

  if (currentAge < 0 || currentAge > 100) return { error: "Enter a current age between 0 and 100." };
  if (retireAge <= currentAge) return { error: "Your retirement age must be greater than your current age." };
  if (retireAge > 100) return { error: "Enter a retirement age of 100 or less." };
  if (planUntil <= retireAge) return { error: "The plan must run past your retirement age. Increase “Plan until age”." };
  if (planUntil > 120) return { error: "Enter a plan-until age of 120 or less." };
  if (monthlyExpense <= 0) return { error: "Enter your monthly expenses, in today's money." };
  if (inflation < 0 || inflation > 50) return { error: "Enter an inflation rate between 0% and 50%." };
  if (returnBefore < 0 || returnBefore > 100 || returnAfter < 0 || returnAfter > 100) return { error: "Enter expected returns between 0% and 100%." };
  if (currentSavings < 0 || otherIncome < 0 || planned < 0) return { error: "Amounts cannot be negative." };
  if (stepUp < 0 || stepUp > 100) return { error: "The yearly increase in savings must be between 0% and 100%." };
  if (Math.round((retireAge - currentAge) * 12) < 1) return { error: "Retirement must be at least one month away." };

  const r = retirementPlan({
    currentAge,
    retireAge,
    planUntil,
    monthlyExpense,
    otherIncome,
    inflationPct: inflation,
    returnBeforePct: returnBefore,
    returnAfterPct: returnAfter,
    currentSavings,
    plannedMonthly: planned,
    stepUpPct: stepUp,
  });
  if (!Number.isFinite(r.corpusNeeded) || !Number.isFinite(r.requiredMonthly)) return { error: "These numbers are too large to calculate. Try smaller values." };

  if (r.netMonthlyToday <= 0) {
    return {
      outputs: [
        { label: "Corpus needed at retirement", value: 0, format: "currency", highlight: true, hint: "your other income covers your expenses" },
        { label: "Monthly savings needed", value: 0, format: "currency" },
      ],
      notes: ["The pension or other income you entered is at least as large as your monthly expenses, so no retirement corpus is needed on these numbers."],
    };
  }

  const years = r.yearsToRetire;
  const retYears = r.retMonths / 12;
  const outputs: NonNullable<CalcResult["outputs"]> = [
    { label: "Corpus needed at retirement", value: r.corpusNeeded, format: "currency", highlight: true, hint: `at age ${retireAge} · ${money(r.corpusToday)} in today's money` },
    {
      label: "Monthly savings needed",
      value: r.requiredMonthly,
      format: "currency",
      hint: r.alreadyOnTrack
        ? "your current savings already cover the goal"
        : stepUp > 0
          ? `first-year amount, rising ${formatNumber(stepUp, { decimals: 2 })}% a year`
          : "saved at the start of each month until you retire",
    },
    { label: "Monthly expense at retirement", value: r.expenseAtRetirement, format: "currency", hint: `${money(r.netMonthlyToday)} a month today, with ${formatNumber(inflation, { decimals: 2 })}% inflation for ${formatNumber(years, { decimals: 1 })} years` },
  ];
  if (currentSavings > 0) outputs.push({ label: "Current savings at retirement", value: r.savingsGrown, format: "currency", hint: `${money(currentSavings)} growing at ${formatNumber(returnBefore, { decimals: 2 })}%` });
  if (r.gap > 0) outputs.push({ label: "Gap to close with new savings", value: r.gap, format: "currency" });
  outputs.push({ label: "Starting withdrawal rate", value: r.withdrawalRatePct, format: "percent", decimals: 2, hint: "first year's spending ÷ corpus" });
  if (r.planned) {
    const lastsText = r.planned.lastsMonths === null ? `Lasts to age ${planUntil}` : `Runs out at ${ageAfter(retireAge, r.planned.lastsMonths)}`;
    outputs.push(
      { label: "Projected corpus with your plan", value: r.planned.projectedCorpus, format: "currency", hint: `saving ${money2(planned)} a month${stepUp > 0 ? `, rising ${formatNumber(stepUp, { decimals: 2 })}% a year` : ""}` },
      { label: r.planned.surplus >= 0 ? "Surplus over the corpus needed" : "Shortfall against the corpus needed", value: Math.abs(r.planned.surplus), format: "currency" },
      { label: "How long your plan lasts", value: lastsText, format: "text", hint: r.planned.lastsMonths === null ? `${money(r.planned.endBalance)} left at age ${planUntil}` : `the plan runs to age ${planUntil}` },
    );
  }

  const warnings: string[] = [];
  if (returnAfter < inflation) warnings.push("The return you expect after retirement is lower than inflation, so your savings lose buying power every year. The corpus needed is much larger as a result.");
  if (retYears < 10) warnings.push("The retirement period is short. Make sure “Plan until age” reflects how long you may need the money.");

  // Chart and table from the required plan, plus your own plan when given.
  const required = yearRows(currentAge, r.accMonths, r.required.balances, r.required.flows);
  const own = r.planned ? yearRows(currentAge, r.accMonths, r.planned.balances, r.planned.flows) : null;
  const labels = [String(currentAge), ...required.map((y) => String(Math.round(y.age * 10) / 10))];
  const series = [{ name: "Required plan", values: [currentSavings, ...required.map((y) => y.balance)] }];
  if (own) series.push({ name: "Your plan", values: [currentSavings, ...own.map((y) => y.balance)] });

  const growth = Math.max(0, r.corpusNeeded - r.savingsGrown - r.contributions);
  const charts: NonNullable<CalcResult["charts"]> = [];
  if (!r.alreadyOnTrack) {
    charts.push({
      type: "donut",
      title: "How the retirement corpus is built",
      format: "currency",
      data: [
        { label: "Current savings, grown", value: r.savingsGrown },
        { label: "Your new savings", value: r.contributions },
        { label: "Growth on new savings", value: growth },
      ],
      centerLabel: "Corpus",
      centerValue: formatCurrency(r.corpusNeeded, cur, { decimals: 0, compact: r.corpusNeeded >= 1e7 }),
    });
  }
  charts.push({ type: "line", title: "Savings and corpus by age", format: "currency", area: true, labels, series });

  const mb = returnBefore / 12 / 100;
  const steps = [
    `Years to retirement = ${retireAge} − ${currentAge} = ${plain(years)}; the plan covers ${plain(retYears)} years of retirement (to age ${planUntil}).`,
    `Monthly spending in the first month of retirement = ${money2(r.netMonthlyToday)} × (1 + ${plain(inflation / 100)})^${plain(years)} = ${money2(r.expenseAtRetirement)}`,
    `Corpus needed = present value of ${r.retMonths} monthly withdrawals, rising once a year with inflation, discounted at ${plain(returnAfter / 12)}% a month = ${money(r.corpusNeeded)}`,
    `Current savings grow to ${money2(currentSavings)} × (1 + ${plain(mb)})^${r.accMonths} = ${money(r.savingsGrown)}`,
    r.alreadyOnTrack
      ? `Gap = ${money(r.corpusNeeded)} − ${money(r.savingsGrown)} ≤ 0, so no new savings are needed.`
      : `Gap = ${money(r.corpusNeeded)} − ${money(r.savingsGrown)} = ${money(r.gap)}; monthly saving = gap ÷ future value of saving 1 a month for ${r.accMonths} months${stepUp > 0 ? " (with the yearly increase)" : ""} = ${money2(r.requiredMonthly)}`,
  ];

  const notes = [
    `After inflation your money grows about ${formatNumber(realReturnPct(returnBefore, inflation), { decimals: 2 })}% a year before retirement and ${formatNumber(realReturnPct(returnAfter, inflation), { decimals: 2 })}% a year after it.`,
    `The first year's withdrawal is ${formatNumber(r.withdrawalRatePct, { decimals: 1 })}% of the corpus. Rules of thumb often use 3–4% for a retirement of about 30 years, so a higher figure means a higher risk of running out.`,
    `You would retire at ${retireAge} and fund ${describeMonths(r.retMonths)} of spending. Living longer than the age you plan for is the biggest risk, so consider a cushion.`,
    "This is a projection with constant returns and inflation. It ignores taxes, fees, one-off costs and market swings, and it is not financial advice.",
  ];

  return {
    outputs,
    warning: warnings.length ? warnings.join(" ") : undefined,
    charts,
    table: {
      title: "Year-by-year plan",
      columns: ["Age", "Phase", "Saved", "Withdrawn", "Balance at year end"],
      rows: required.map((y) => [
        Math.round(y.age * 10) / 10,
        y.phase,
        y.flow > 0 ? money(y.flow) : "—",
        y.flow < 0 ? money(-y.flow) : "—",
        money(y.balance),
      ]),
      align: ["left", "left", "right", "right", "right"],
      maxHeight: 420,
    },
    notes,
    steps,
  };
}
