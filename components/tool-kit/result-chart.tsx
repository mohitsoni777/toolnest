"use client";

import { BarChart, DonutChart, LineChart } from "@/components/charts";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";

export type ChartFormat = "number" | "currency" | "percent";

export type ChartSpec =
  | { type: "donut"; title?: string; data: { label: string; value: number; color?: string }[]; format?: ChartFormat; centerLabel?: string; centerValue?: string }
  | { type: "bar"; title?: string; data: { label: string; value: number; color?: string }[]; format?: ChartFormat }
  | { type: "line"; title?: string; labels: string[]; series: { name: string; values: number[]; color?: string }[]; format?: ChartFormat; area?: boolean };

export function chartFormatter(format: ChartFormat | undefined, currency: string) {
  return (n: number) =>
    format === "currency"
      ? formatCurrency(n, currency, { decimals: Math.abs(n) >= 1000 ? 0 : 2, compact: Math.abs(n) >= 1e7 })
      : format === "percent"
        ? formatPercent(n, 1)
        : formatNumber(n, { decimals: 2, compact: Math.abs(n) >= 1e7 });
}

export function ResultChart({ spec, currency = "USD" }: { spec: ChartSpec; currency?: string }) {
  const fmt = chartFormatter(spec.format, currency);
  return (
    <div>
      {spec.title && <p className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">{spec.title}</p>}
      {spec.type === "donut" ? (
        <DonutChart data={spec.data} format={fmt} centerLabel={spec.centerLabel} centerValue={spec.centerValue} />
      ) : spec.type === "bar" ? (
        <BarChart data={spec.data} format={fmt} />
      ) : (
        <LineChart labels={spec.labels} series={spec.series} format={fmt} area={spec.area} />
      )}
    </div>
  );
}
