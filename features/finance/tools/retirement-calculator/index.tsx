"use client";

import { CalculatorTool } from "@/components/tool-kit";
import { compute, fields } from "./calc";

export default function RetirementCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency
      storageKey="retirement-calculator"
      formula={
        <>
          <p>
            Spending at retirement = monthly expense today × (1 + inflation)<sup>years to retire</sup>
          </p>
          <p>
            Corpus needed = Σ withdrawal<sub>j</sub> ÷ (1 + ρ)<sup>j</sup> over every month j of retirement, where ρ is the monthly return after
            retirement (annual ÷ 12) and withdrawals are taken at the start of each month and rise with inflation once a year.
          </p>
          <p>
            Monthly saving = (corpus − current savings × (1 + i)<sup>n</sup>) ÷ future value of saving 1 a month for n months, where i is the
            monthly return before retirement. Deposits are made at the start of each month; with a yearly increase they rise every 12 months.
          </p>
        </>
      }
    />
  );
}
