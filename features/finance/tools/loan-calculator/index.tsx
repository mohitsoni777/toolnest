"use client";

import { CalculatorTool } from "@/components/tool-kit";
import { compute, fields } from "./calc";

export default function LoanCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency
      storageKey="loan-calculator"
      formula={
        <>
          <p>
            Payment = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1)
          </p>
          <p>
            P is the loan amount, r is the monthly interest rate (annual rate ÷ 12 ÷ 100) and n is the number of monthly payments. Every month
            the interest is the remaining balance × r, and the rest of the payment repays principal. An extra payment is applied to principal
            in the same month, so later interest is calculated on a smaller balance.
          </p>
          <p>
            APR including fees is the monthly rate j (× 12) at which all payments, discounted at j, add up to the amount you actually received
            (loan amount − upfront fee). It is found numerically.
          </p>
        </>
      }
    />
  );
}
