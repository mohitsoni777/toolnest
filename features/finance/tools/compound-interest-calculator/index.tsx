"use client";

import { CalculatorTool } from "@/components/tool-kit";
import { compute, fields } from "./calc";

export default function CompoundInterestCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency
      storageKey="compound-interest-calculator"
      formula={
        <>
          <p>
            A = P × (1 + r/n)<sup>n×t</sup>, and with continuous compounding A = P × e<sup>r×t</sup>
          </p>
          <p>
            P is the starting amount, r is the annual rate as a decimal, n is how many times a year interest is added and t is the time in
            years. Compound interest is A − P. The effective annual rate is (1 + r/n)<sup>n</sup> − 1.
          </p>
          <p>
            Regular deposits are added month by month. Interest is credited at the equivalent monthly rate of the compounding frequency you
            chose, so deposits earn interest from the day they are made. Deposits at the start of a period earn one extra period of interest
            compared with deposits at the end.
          </p>
        </>
      }
    />
  );
}
