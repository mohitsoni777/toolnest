"use client";

import { CalculatorTool } from "@/components/tool-kit";
import { compute, fields } from "./calc";

export default function SimpleInterestCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency
      storageKey="simple-interest-calculator"
      formula={
        <>
          <p>
            Interest I = P × R × T and total amount A = P + I
          </p>
          <p>
            P is the principal, R is the yearly rate as a decimal (6% = 0.06) and T is the time in years. Months are divided by 12 and days by
            365. A rate quoted per month is multiplied by 12 to get the yearly rate. Because interest is never added back to the principal, the
            balance grows in a straight line.
          </p>
          <p>
            To find another value the formula is rearranged: P = I ÷ (R × T), R = I ÷ (P × T), T = I ÷ (P × R).
          </p>
        </>
      }
    />
  );
}
