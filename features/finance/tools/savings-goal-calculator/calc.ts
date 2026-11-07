import { bool, num, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatNumber } from "@/lib/format";
import { growthChart } from "../../_shared/finance-p0-1/growth-view";
import { describeMonths, growthByYear, monthlyRate, simulateGrowth, type GrowthPoint } from "../../_shared/finance-p0-1/math";
import { goalAtMonth, monthsToGoal, planDeposit, type GoalInput } from "./logic";

export const fields: FieldDef[] = [
  {
    type: "segmented",
    key: "solve",
    label: "What do you want to find?",
    default: "deposit",
    width: "full",
    options: [
      { value: "deposit", label: "Monthly savings needed" },
      { value: "time", label: "Time to reach the goal" },
    ],
  },
  { type: "number", key: "goal", label: "Savings goal", default: 20_000, min: 0, width: "full", hint: "The amount you want to have saved." },
  {
    type: "number",
    key: "time",
    label: "Time period",
    default: 3,
    min: 0,
    showIf: (v) => v.solve !== "time",
    units: [
      { value: "years", label: "Years" },
      { value: "months", label: "Months" },
    ],
  },
  { type: "number", key: "deposit", label: "Monthly deposit", default: 400, min: 0, showIf: (v) => v.solve === "time", hint: "What you can save each month." },
  { type: "number", key: "current", label: "Current savings", default: 2_000, min: 0, optional: true, placeholder: "0" },
  { type: "number", key: "rate", label: "Interest on savings", default: 4, min: 0, max: 100, step: 0.1, suffix: "% / year", hint: "Compounded monthly. Use 0 for cash that earns nothing." },
  { type: "number", key: "inflation", label: "Inflation (optional)", default: null, min: 0, max: 50, step: 0.1, optional: true, suffix: "% / year", placeholder: "0", width: "full", hint: "Treats the goal as today's money and raises it by inflation until you reach it." },
  { type: "toggle", key: "atStart", label: "I deposit at the start of each month", default: false, width: "full" },
  { type: "toggle", key: "monthlyTable", label: "Show month-by-month schedule", default: false, width: "full" },
];

export function compute(v: Values & { currency: string }): CalcResult {
  const cur = v.currency;
  const money = (n: number) => formatCurrency(n, cur, { decimals: 2 });
  const plain = (n: number) => formatNumber(n, { decimals: 4 });

  const solve = v.solve === "time" ? "time" : "deposit";
  const goal = num(v, "goal");
  const current = num(v, "current");
  const rate = num(v, "rate");
  const inflation = num(v, "inflation");
  const atStart = bool(v, "atStart");
  const depositInput = num(v, "deposit");
  const months = Math.round(str(v, "timeUnit", "years") === "months" ? num(v, "time") : num(v, "time") * 12);

  if (goal <= 0) return { error: "Enter a savings goal greater than zero." };
  if (current < 0) return { error: "Current savings cannot be negative." };
  if (rate < 0 || rate > 100) return { error: "Enter an interest rate between 0% and 100%." };
  if (inflation < 0 || inflation > 50) return { error: "Enter an inflation rate between 0% and 50%." };
  if (solve === "deposit") {
    if (months < 1) return { error: "The time period must be at least one month." };
    if (months > 1200) return { error: "The time period can be at most 100 years." };
  } else if (depositInput <= 0 && current < goal) {
    return { error: "Enter a monthly deposit greater than zero." };
  }

  const input: GoalInput = { goal, inflationPct: inflation, current, ratePct: rate, atStart };
  const i = monthlyRate(rate, "monthly");
  let totalMonths = months;
  let deposit = 0;
  let target = 0;
  let alreadyThere = false;
  let currentGrown = 0;
  let points: GrowthPoint[];

  if (solve === "deposit") {
    const plan = planDeposit(input, months);
    deposit = plan.deposit;
    target = plan.target;
    alreadyThere = plan.alreadyThere;
    currentGrown = plan.currentGrown;
    points = plan.points;
  } else {
    const m = monthsToGoal(input, depositInput);
    if (m === null) return { error: "With these numbers the goal is not reached within 100 years. Increase the monthly deposit or the interest rate, or lower the goal." };
    deposit = depositInput;
    totalMonths = m;
    target = m === 0 ? goal : goalAtMonth(input, m);
    alreadyThere = m === 0;
    currentGrown = current * (1 + i) ** m;
    points = simulateGrowth({ principal: current, ratePct: rate, months: Math.max(1, m), compounding: "monthly", deposit: m === 0 ? 0 : deposit, depositEvery: 1, depositAt: atStart ? "start" : "end" });
  }
  if (!Number.isFinite(deposit) || !Number.isFinite(target)) return { error: "These numbers are too large to calculate. Try smaller values." };

  const last = points[points.length - 1];
  const years = growthByYear(points);
  const deposits = last.deposited - current;
  const interest = last.interest;
  const when = atStart ? "start" : "end";
  const outputs: NonNullable<CalcResult["outputs"]> = [];

  if (solve === "deposit") {
    outputs.push(
      {
        label: "Monthly savings needed",
        value: deposit,
        format: "currency",
        highlight: true,
        hint: alreadyThere ? "your current savings already reach the goal" : `for ${describeMonths(months)}, deposited at the ${when} of each month`,
      },
      { label: "Goal amount", value: target, format: "currency", hint: inflation > 0 ? `${money(goal)} in today's money, raised by inflation` : undefined },
    );
    if (!alreadyThere) {
      outputs.push(
        { label: "Per week (about)", value: (deposit * 12) / 52, format: "currency", hint: "the same plan, saved weekly" },
        { label: "Total new deposits", value: deposit * months, format: "currency" },
        { label: "Interest earned", value: interest, format: "currency" },
      );
    }
    if (current > 0) outputs.push({ label: "Current savings after growth", value: currentGrown, format: "currency", hint: `${formatNumber((current / target) * 100, { decimals: 1 })}% of the goal is already saved` });
  } else {
    outputs.push(
      {
        label: "Time to reach the goal",
        value: alreadyThere ? "Already reached" : describeMonths(totalMonths),
        format: "text",
        highlight: true,
        hint: alreadyThere ? "your current savings are at least the goal" : `${totalMonths} months of saving ${money(deposit)}`,
      },
      { label: "Goal amount", value: target, format: "currency", hint: inflation > 0 ? `${money(goal)} in today's money, raised by inflation` : undefined },
    );
    if (!alreadyThere) {
      outputs.push(
        { label: "Total new deposits", value: deposit * totalMonths, format: "currency" },
        { label: "Interest earned", value: interest, format: "currency" },
        { label: "Balance when you reach it", value: last.balance, format: "currency" },
      );
    }
  }

  const shownMonths = Math.max(1, totalMonths);
  const chart = growthChart(points, years, shownMonths);
  const goalSeries = chart.points.map((p) => (inflation > 0 ? goalAtMonth(input, p.month) : goal));
  const hasDeposit = deposit > 0 && !alreadyThere;
  const showMonthly = bool(v, "monthlyTable");

  const table: NonNullable<CalcResult["table"]> = showMonthly
    ? {
        title: "Month-by-month schedule",
        columns: ["Month", "Deposit", "Interest earned", "Balance"],
        rows: points.slice(1).map((p, k) => [p.month, money(p.deposited - points[k].deposited), money(p.interest - points[k].interest), money(p.balance)]),
        maxHeight: 420,
      }
    : {
        title: "Year-by-year schedule",
        columns: ["Year", "Deposits", "Interest earned", "Balance"],
        rows: years.map((y) => [y.year * 12 > shownMonths ? `${y.year} (partial)` : y.year, money(y.deposits), money(y.interest), money(y.balance)]),
      };

  const steps: string[] = [];
  if (solve === "deposit") {
    if (inflation > 0) steps.push(`Goal in future money = ${money(goal)} × (1 + ${plain(inflation / 100)})^${plain(months / 12)} = ${money(target)}`);
    steps.push(
      `Months n = ${months}; monthly rate i = ${plain(rate)}% ÷ 12 = ${plain(i * 100)}%`,
      `Current savings grow to ${money(current)} × (1 + i)^n = ${money(currentGrown)}`,
      `Still needed = ${money(target)} − ${money(currentGrown)} = ${money(Math.max(0, target - currentGrown))}`,
      alreadyThere
        ? "The current savings already reach the goal, so no new deposits are needed."
        : `Deposit = still needed ÷ [((1 + i)^n − 1) ÷ i${atStart ? " × (1 + i)" : ""}] = ${money(deposit)} a month`,
    );
  } else {
    steps.push(
      `Each month the balance grows by i = ${plain(i * 100)}% and ${money(depositInput)} is added at the ${when} of the month.`,
      alreadyThere ? "The current savings are already at least the goal." : `After ${totalMonths} months the balance is ${money(last.balance)}, which reaches the goal of ${money(target)}.`,
    );
  }

  const notes: string[] = [];
  if (hasDeposit && interest > 0 && last.balance > 0) notes.push(`About ${Math.round((interest / last.balance) * 100)}% of the final balance comes from interest.`);
  if (hasDeposit && solve === "deposit") notes.push("If this monthly amount is too high, try a longer period, a lower goal or a higher expected interest rate.");
  if (inflation > 0) notes.push("With inflation, the goal grows every month, so saving earlier is cheaper than saving later.");
  notes.push("Savings interest is assumed to stay constant and to be compounded monthly. Taxes and fees are not included.");

  return {
    outputs,
    charts: [
      {
        type: "donut",
        title: "Where the goal comes from",
        format: "currency",
        data: [
          { label: "Current savings", value: current },
          { label: "New deposits", value: Math.max(0, deposits) },
          { label: "Interest", value: Math.max(0, interest) },
        ],
        centerLabel: "Balance",
        centerValue: formatCurrency(last.balance, cur, { decimals: 0, compact: last.balance >= 1e7 }),
      },
      {
        type: "line",
        title: "Progress towards the goal",
        format: "currency",
        area: true,
        labels: chart.labels,
        series: [
          { name: "Balance", values: chart.points.map((p) => p.balance) },
          { name: "Money you put in", values: chart.points.map((p) => p.deposited) },
          { name: "Goal", values: goalSeries },
        ],
      },
    ],
    table,
    notes,
    steps,
  };
}
