"use client";

import { CalculatorTool } from "@/components/tool-kit";
import { compute, fields } from "./calc";

export default function InflationCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency
      storageKey="inflation-calculator"
      formula={
        <>
          <p>
            Future cost = amount × (1 + r)<sup>n</sup>, and worth in today&apos;s money = future amount ÷ (1 + r)<sup>n</sup>
          </p>
          <p>
            r is the yearly inflation rate as a decimal and n is the number of years. Each year&apos;s price rise applies to the already higher
            price, so inflation compounds. The loss of purchasing power is 1 − 1 ÷ (1 + r)<sup>n</sup>.
          </p>
          <p>
            Average inflation between two prices = (ending price ÷ starting price)<sup>1/n</sup> − 1. Real return = (1 + nominal return) ÷
            (1 + inflation) − 1. Prices double in ln 2 ÷ ln(1 + r) years, which the rule of 72 approximates as 72 ÷ rate.
          </p>
        </>
      }
    />
  );
}
