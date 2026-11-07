"use client";

import { CalculatorTool } from "@/components/tool-kit";
import { compute, fields } from "./calc";

export default function FdCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="fd-calculator"
      formula={
        <>
          <p>
            Cumulative FD: Maturity = P × (1 + r/n)<sup>n × t</sup>
          </p>
          <p>
            P is the deposit, r is the yearly rate as a decimal (the senior citizen extra is added to it), n is the number of compounding
            periods per year and t is the tenure in years. If the tenure is not a whole number of periods, the days left over earn simple
            interest at the same rate. With no compounding, Maturity = P × (1 + r × t).
          </p>
          <p>
            Payout FD: interest per payout = P × r ÷ n, and the deposit is returned at maturity. The effective annual yield is
            (maturity ÷ P)<sup>1/t</sup> − 1. The post-tax figure subtracts your tax rate × the total interest.
          </p>
        </>
      }
    />
  );
}
