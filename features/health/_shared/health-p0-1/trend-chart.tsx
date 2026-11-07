/**
 * A small SVG line chart whose vertical axis fits the data (the kit's LineChart always starts at zero,
 * which flattens weight and measurement trends). Colors work in light and dark mode.
 */
import { cn } from "@/lib/cn";

export const TREND_COLORS = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export interface TrendSeries {
  name: string;
  /** One value per label; null leaves a gap. */
  values: (number | null)[];
  color?: string;
  dashed?: boolean;
}

export interface TrendChartProps {
  labels: string[];
  series: TrendSeries[];
  format?: (n: number) => string;
  height?: number;
  area?: boolean;
  /** A dashed horizontal line, such as a goal weight. */
  reference?: { value: number; label: string };
  className?: string;
}

/** Rounded tick values covering [min, max]. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const step0 = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const norm = step0 / mag;
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.5; v += step) ticks.push(Number(v.toPrecision(12)));
  return ticks;
}

const defaultFormat = (n: number): string => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(n);

export function TrendChart({ labels, series, format = defaultFormat, height = 240, area = false, reference, className }: TrendChartProps) {
  const W = 600;
  const H = height;
  const pad = { l: 56, r: 14, t: 14, b: 32 };
  const all = [...series.flatMap((s) => s.values), reference?.value].filter((n): n is number => typeof n === "number" && Number.isFinite(n));
  if (all.length === 0 || labels.length === 0) return null;

  const ticks = niceTicks(Math.min(...all), Math.max(...all));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const n = Math.max(1, labels.length - 1);
  const x = (i: number) => (labels.length === 1 ? (pad.l + W - pad.r) / 2 : pad.l + ((W - pad.l - pad.r) * i) / n);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - (v - lo) / (hi - lo || 1));
  const every = Math.max(1, Math.ceil(labels.length / 7));
  const showDots = labels.length <= 40;
  const colorOf = (i: number, s: TrendSeries) => s.color ?? TREND_COLORS[i % TREND_COLORS.length];

  return (
    <figure className={cn("w-full", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={series.map((s) => s.name).join(", ") + " over time"}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="stroke-zinc-200 dark:stroke-zinc-800" strokeWidth="1" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="fill-zinc-500 text-[11px] dark:fill-zinc-400">
              {format(t)}
            </text>
          </g>
        ))}
        {labels.map((l, i) =>
          i % every === 0 || i === labels.length - 1 ? (
            <text key={i} x={x(i)} y={H - 10} textAnchor="middle" className="fill-zinc-500 text-[11px] dark:fill-zinc-400">
              {l}
            </text>
          ) : null,
        )}
        {reference && (
          <g>
            <line x1={pad.l} x2={W - pad.r} y1={y(reference.value)} y2={y(reference.value)} stroke="#a1a1aa" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x={W - pad.r} y={y(reference.value) - 5} textAnchor="end" className="fill-zinc-500 text-[11px] dark:fill-zinc-400">
              {reference.label}
            </text>
          </g>
        )}
        {series.map((s, si) => {
          const color = colorOf(si, s);
          const points = s.values.map((v, i) => (typeof v === "number" && Number.isFinite(v) ? { i, v } : null));
          // Split into runs so gaps (null values) break the line.
          const runs: { i: number; v: number }[][] = [];
          let run: { i: number; v: number }[] = [];
          for (const p of points) {
            if (p) run.push(p);
            else if (run.length) {
              runs.push(run);
              run = [];
            }
          }
          if (run.length) runs.push(run);
          return (
            <g key={s.name}>
              {runs.map((r, ri) => {
                const pts = r.map((p) => `${x(p.i)},${y(p.v)}`).join(" ");
                return (
                  <g key={ri}>
                    {area && r.length > 1 && <polygon points={`${x(r[0].i)},${H - pad.b} ${pts} ${x(r[r.length - 1].i)},${H - pad.b}`} fill={color} opacity="0.1" />}
                    {r.length > 1 && <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? "6 4" : undefined} />}
                  </g>
                );
              })}
              {(showDots || runs.every((r) => r.length === 1)) &&
                points.map((p) =>
                  p ? (
                    <circle key={p.i} cx={x(p.i)} cy={y(p.v)} r="3.5" fill={color} className="stroke-white dark:stroke-zinc-900" strokeWidth="1.5">
                      <title>{`${labels[p.i]}: ${format(p.v)}`}</title>
                    </circle>
                  ) : null,
                )}
            </g>
          );
        })}
      </svg>
      {(series.length > 1 || reference) && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
          {series.map((s, i) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: colorOf(i, s) }} />
              {s.name}
            </li>
          ))}
          {reference && (
            <li className="flex items-center gap-1.5">
              <span className="h-0 w-3 shrink-0 border-t-2 border-dashed border-zinc-400" />
              {reference.label}
            </li>
          )}
        </ul>
      )}
    </figure>
  );
}
