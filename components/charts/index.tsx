/**
 * Small dependency-free SVG charts. Responsive via viewBox; colors work in light and dark.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const CHART_COLORS = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#f97316", "#84cc16", "#ec4899", "#64748b"];

type Fmt = (n: number) => string;
const defaultFmt: Fmt = (n) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2, notation: Math.abs(n) >= 1e6 ? "compact" : "standard" }).format(n);

function Legend({ items }: { items: { label: string; color: string; value?: string }[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          <span className="size-2.5 shrink-0 rounded-sm" style={{ background: it.color }} />
          <span>{it.label}</span>
          {it.value && <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">{it.value}</span>}
        </li>
      ))}
    </ul>
  );
}

function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) {
    max = min + 1;
  }
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const norm = step0 / mag;
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.5; v += step) ticks.push(Number(v.toPrecision(12)));
  return ticks;
}

export interface DonutChartProps {
  data: { label: string; value: number; color?: string }[];
  format?: Fmt;
  centerLabel?: ReactNode;
  centerValue?: ReactNode;
  size?: number;
  className?: string;
}

export function DonutChart({ data, format = defaultFmt, centerLabel, centerValue, size = 200, className }: DonutChartProps) {
  const items = data.filter((d) => d.value > 0);
  const total = items.reduce((s, d) => s + d.value, 0);
  const r = 70;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <figure className={cn("flex flex-col items-center", className)}>
      <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label="Donut chart">
        <circle cx="100" cy="100" r={r} fill="none" strokeWidth="26" className="stroke-zinc-100 dark:stroke-zinc-800" />
        {total > 0 &&
          items.map((d, i) => {
            const len = (d.value / total) * c;
            const el = (
              <circle
                key={d.label}
                cx="100"
                cy="100"
                r={r}
                fill="none"
                stroke={d.color ?? CHART_COLORS[i % CHART_COLORS.length]}
                strokeWidth="26"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 100 100)"
              >
                <title>{`${d.label}: ${format(d.value)} (${((d.value / total) * 100).toFixed(1)}%)`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
        {(centerLabel || centerValue) && (
          <>
            <text x="100" y="94" textAnchor="middle" className="fill-zinc-500 text-[11px] dark:fill-zinc-400">{centerLabel}</text>
            <text x="100" y="114" textAnchor="middle" className="fill-zinc-900 text-[15px] font-semibold dark:fill-zinc-100">{centerValue}</text>
          </>
        )}
      </svg>
      <Legend
        items={items.map((d, i) => ({
          label: d.label,
          color: d.color ?? CHART_COLORS[i % CHART_COLORS.length],
          value: `${format(d.value)} · ${total ? ((d.value / total) * 100).toFixed(1) : 0}%`,
        }))}
      />
    </figure>
  );
}

export interface BarChartProps {
  data: { label: string; value: number; color?: string }[];
  format?: Fmt;
  height?: number;
  className?: string;
}

export function BarChart({ data, format = defaultFmt, height = 220, className }: BarChartProps) {
  const W = 600;
  const H = height;
  const pad = { l: 56, r: 12, t: 12, b: 44 };
  const vals = data.map((d) => d.value);
  const ticks = niceTicks(Math.min(0, ...vals), Math.max(0, ...vals));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - (v - lo) / (hi - lo || 1));
  const bw = (W - pad.l - pad.r) / Math.max(1, data.length);
  return (
    <figure className={cn("w-full", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Bar chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="stroke-zinc-200 dark:stroke-zinc-800" strokeWidth="1" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="fill-zinc-500 text-[11px] dark:fill-zinc-400">{format(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.l + i * bw + bw * 0.15;
          const top = y(Math.max(0, d.value));
          const h = Math.abs(y(d.value) - y(0));
          return (
            <g key={d.label + i}>
              <rect x={x} y={top} width={bw * 0.7} height={Math.max(1, h)} rx="3" fill={d.color ?? CHART_COLORS[i % CHART_COLORS.length]}>
                <title>{`${d.label}: ${format(d.value)}`}</title>
              </rect>
              <text x={x + bw * 0.35} y={H - pad.b + 16} textAnchor="middle" className="fill-zinc-600 text-[11px] dark:fill-zinc-400">
                {d.label.length > 12 ? d.label.slice(0, 11) + "…" : d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export interface LineChartProps {
  labels: string[];
  series: { name: string; values: number[]; color?: string }[];
  format?: Fmt;
  height?: number;
  area?: boolean;
  className?: string;
}

export function LineChart({ labels, series, format = defaultFmt, height = 240, area = false, className }: LineChartProps) {
  const W = 600;
  const H = height;
  const pad = { l: 60, r: 12, t: 12, b: 36 };
  const all = series.flatMap((s) => s.values).filter(Number.isFinite);
  const ticks = niceTicks(Math.min(0, ...all), Math.max(...all, 0));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const n = Math.max(1, labels.length - 1);
  const x = (i: number) => pad.l + ((W - pad.l - pad.r) * i) / n;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - (v - lo) / (hi - lo || 1));
  const every = Math.max(1, Math.ceil(labels.length / 8));
  return (
    <figure className={cn("w-full", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Line chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="stroke-zinc-200 dark:stroke-zinc-800" strokeWidth="1" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="fill-zinc-500 text-[11px] dark:fill-zinc-400">{format(t)}</text>
          </g>
        ))}
        {labels.map((l, i) =>
          i % every === 0 || i === labels.length - 1 ? (
            <text key={i} x={x(i)} y={H - 12} textAnchor="middle" className="fill-zinc-500 text-[11px] dark:fill-zinc-400">{l}</text>
          ) : null,
        )}
        {series.map((s, si) => {
          const color = s.color ?? CHART_COLORS[si % CHART_COLORS.length];
          const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
          return (
            <g key={s.name}>
              {area && s.values.length > 1 && (
                <polygon points={`${x(0)},${y(Math.max(lo, 0))} ${pts} ${x(s.values.length - 1)},${y(Math.max(lo, 0))}`} fill={color} opacity="0.12" />
              )}
              <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          );
        })}
      </svg>
      {series.length > 1 && <Legend items={series.map((s, i) => ({ label: s.name, color: s.color ?? CHART_COLORS[i % CHART_COLORS.length] }))} />}
    </figure>
  );
}
