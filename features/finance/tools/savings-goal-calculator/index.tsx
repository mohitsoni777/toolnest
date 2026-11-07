"use client";

import { CalculatorTool } from "@/components/tool-kit";
import { compute, fields } from "./calc";

export default function SavingsGoalCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency
      storageKey="savings-goal-calculator"
      formula={
        <>
          <p>
            Monthly deposit = (goal − current savings × (1 + i)<sup>n</sup>) ÷ [((1 + i)<sup>n</sup> − 1) ÷ i]
          </p>
          <p>
            i is the monthly interest rate (annual rate ÷ 12 ÷ 100) and n is the number of months. If you deposit at the start of each month the
            divisor is multiplied by (1 + i). With a 0% rate the deposit is simply (goal − current savings) ÷ n.
          </p>
          <p>
            With inflation, the goal is first raised to goal × (1 + inflation)<sup>years</sup>. To find the time instead, the balance is
            simulated month by month (interest, then your deposit) until it reaches the goal.
          </p>
        </>
      }
    />
  );
}
