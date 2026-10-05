"use client";

import { histogramStats, lumaHistogram, type ToneStats } from "./filters";

const H = 100;

/** Peak used to scale the chart, ignoring the pure black/white bins so clipping spikes don't flatten it. */
function peakOf(...hists: Uint32Array[]): number {
  let peak = 1;
  for (const h of hists) for (let i = 1; i < 255; i++) peak = Math.max(peak, h[i]);
  return peak;
}

function areaPath(h: Uint32Array, peak: number): string {
  let d = `M0 ${H}`;
  for (let i = 0; i < 256; i++) d += ` L${i} ${H - Math.min(1, h[i] / peak) * H}`;
  return `${d} L255 ${H} Z`;
}

function linePath(h: Uint32Array, peak: number): string {
  let d = "";
  for (let i = 0; i < 256; i++) d += `${i ? " L" : "M"}${i} ${H - Math.min(1, h[i] / peak) * H}`;
  return d;
}

const pct = (n: number) => `${n < 0.1 && n > 0 ? "<0.1" : Math.round(n * 10) / 10}%`;

function statRows(b: ToneStats, a: ToneStats): [string, string, string][] {
  return [
    ["Average brightness", pct((b.mean / 255) * 100), pct((a.mean / 255) * 100)],
    ["Contrast (std. deviation)", `${Math.round(b.stdDev)}`, `${Math.round(a.stdDev)}`],
    ["Pure black pixels", pct(b.clippedLow), pct(a.clippedLow)],
    ["Pure white pixels", pct(b.clippedHigh), pct(a.clippedHigh)],
  ];
}

/** Luminance histogram of the original (gray area) and the result (blue line), with tone statistics. */
export function TonePanel({ before, after }: { before: ImageData; after: ImageData }) {
  const hb = lumaHistogram(before.data);
  const ha = lumaHistogram(after.data);
  const peak = peakOf(hb, ha);
  const rows = statRows(histogramStats(hb), histogramStats(ha));
  return (
    <div className="grid gap-3 border-t border-zinc-100 pt-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] dark:border-zinc-800">
      <figure className="min-w-0">
        <svg viewBox={`0 0 255 ${H}`} preserveAspectRatio="none" className="h-28 w-full rounded-md bg-zinc-50 dark:bg-zinc-900" role="img" aria-label="Brightness histogram of the original and the result">
          <path d={areaPath(hb, peak)} className="fill-zinc-300 dark:fill-zinc-700" />
          <path d={linePath(ha, peak)} className="fill-none stroke-blue-600 dark:stroke-blue-400" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        </svg>
        <figcaption className="mt-1 flex flex-wrap justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span>Shadows</span>
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span aria-hidden className="inline-block size-2.5 rounded-sm bg-zinc-300 dark:bg-zinc-700" /> Original
            </span>
            <span className="flex items-center gap-1">
              <span aria-hidden className="inline-block h-0.5 w-3 bg-blue-600 dark:bg-blue-400" /> Result
            </span>
          </span>
          <span>Highlights</span>
        </figcaption>
      </figure>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-zinc-500 dark:text-zinc-400">
            <th scope="col" className="pb-1 text-left font-medium">
              Tones
            </th>
            <th scope="col" className="pb-1 text-right font-medium">
              Original
            </th>
            <th scope="col" className="pb-1 text-right font-medium">
              Result
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, b, a]) => (
            <tr key={label} className="border-t border-zinc-100 dark:border-zinc-800">
              <td className="py-1 text-zinc-600 dark:text-zinc-400">{label}</td>
              <td className="py-1 text-right tabular-nums text-zinc-700 dark:text-zinc-300">{b}</td>
              <td className="py-1 text-right font-medium tabular-nums text-zinc-900 dark:text-zinc-100">{a}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
