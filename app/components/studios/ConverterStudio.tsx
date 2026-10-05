"use client";

import { useState } from "react";
import { Repeat, DollarSign, Calculator } from "lucide-react";

interface ConverterStudioProps {
  toolId?: string;
}

export default function ConverterStudio({ toolId = "unit-converter" }: ConverterStudioProps) {
  // 1. Unit Converter State
  const [unitCategory, setUnitCategory] = useState<"length" | "weight" | "temperature">("length");
  const [unitValue, setUnitValue] = useState(1);

  const getLengthConversion = () => {
    return {
      meters: unitValue,
      kilometers: unitValue / 1000,
      miles: unitValue * 0.000621371,
      feet: unitValue * 3.28084,
      inches: unitValue * 39.3701,
    };
  };

  // 2. Loan Calculator State
  const [loanAmount, setLoanAmount] = useState(250000);
  const [interestRate, setInterestRate] = useState(5.5);
  const [loanTermYears, setLoanTermYears] = useState(30);

  const calculateLoan = () => {
    const monthlyRate = interestRate / 100 / 12;
    const totalPayments = loanTermYears * 12;
    if (monthlyRate === 0) {
      return { monthlyPayment: loanAmount / totalPayments, totalPayment: loanAmount, totalInterest: 0 };
    }
    const monthlyPayment =
      (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, totalPayments)) /
      (Math.pow(1 + monthlyRate, totalPayments) - 1);
    const totalPayment = monthlyPayment * totalPayments;
    const totalInterest = totalPayment - loanAmount;
    return { monthlyPayment, totalPayment, totalInterest };
  };

  const { monthlyPayment, totalPayment, totalInterest } = calculateLoan();

  return (
    <div className="space-y-6">

      {/* UNIT CONVERTER */}
      {toolId === "unit-converter" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Repeat className="w-5 h-5 text-amber-500" />
              Universal Unit Converter
            </h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 mb-1">Enter Value (Meters)</label>
            <input
              type="number"
              value={unitValue}
              onChange={(e) => setUnitValue(Number(e.target.value))}
              className="w-full p-3 font-mono text-base bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Object.entries(getLengthConversion()).map(([unit, val]) => (
              <div key={unit} className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">{unit}</span>
                <span className="font-mono text-base font-extrabold text-amber-600 dark:text-amber-400">
                  {val.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LOAN CALCULATOR */}
      {toolId === "loan-calculator" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-500" />
              Loan & Mortgage Calculator
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Loan Principal ($)</label>
              <input
                type="number"
                value={loanAmount}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                className="w-full p-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Interest Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="w-full p-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Term (Years)</label>
              <input
                type="number"
                value={loanTermYears}
                onChange={(e) => setLoanTermYears(Number(e.target.value))}
                className="w-full p-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
          </div>

          {/* Results cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl text-center">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">Monthly Payment</span>
              <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-300">
                ${monthlyPayment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-center">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Total Interest</span>
              <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">
                ${totalInterest.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-center">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Total Cost</span>
              <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">
                ${totalPayment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
