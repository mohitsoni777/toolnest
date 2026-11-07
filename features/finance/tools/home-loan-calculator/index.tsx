"use client";

import { CalculatorTool } from "@/components/tool-kit";
import { compute, fields } from "./calc";

export default function HomeLoanCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="home-loan-calculator"
      formula={
        <>
          <p>
            Loan amount = property value − down payment, and EMI = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1)
          </p>
          <p>
            P is the loan amount, r is the monthly rate (annual rate ÷ 12 ÷ 100) and n is the number of monthly installments. Each month the
            interest is the balance × r and the rest of the EMI repays principal. Extra EMIs and yearly lump sums reduce the principal in the
            month they are paid, which shortens the loan.
          </p>
          <p>
            Total cost of the home = property value + total interest + processing fee + stamp duty + other one-time costs. Running costs
            (property tax, insurance, maintenance) are shown separately in the monthly outgo.
          </p>
        </>
      }
    />
  );
}
