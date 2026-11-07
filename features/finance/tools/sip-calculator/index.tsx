"use client";

import { CalculatorTool } from "@/components/tool-kit";
import { compute, fields } from "./calc";

export default function SipCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="sip-calculator"
      formula={
        <>
          <p>
            FV = P × [((1 + i)<sup>n</sup> − 1) ÷ i] × (1 + i)
          </p>
          <p>
            P is the monthly installment, i is the monthly return (annual rate ÷ 12 ÷ 100) and n is the number of months. Returns compound
            monthly and each installment is invested at the start of the month, so it earns that month&apos;s return. Invested amount = P × n,
            and estimated returns = FV − invested amount.
          </p>
          <p>
            With a step-up, the installment is multiplied by (1 + step-up) every 12 months. An initial lump sum grows at the same monthly rate.
            Value in today&apos;s money = FV ÷ (1 + inflation)<sup>years</sup>.
          </p>
        </>
      }
    />
  );
}
