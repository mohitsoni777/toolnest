import { cn } from "@/lib/cn";
import { BMI_BANDS, type BmiScheme } from "../../_shared/health-p0-1/formulas";

const SCALE_MIN = 15;
const SCALE_MAX = 40;

const BAND_COLOR: Record<string, string> = {
  under: "bg-sky-400",
  normal: "bg-emerald-500",
  over: "bg-amber-400",
  ob1: "bg-orange-500",
  ob2: "bg-red-500",
  ob3: "bg-red-700",
};

const pct = (v: number): number => ((Math.min(SCALE_MAX, Math.max(SCALE_MIN, v)) - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;

/** A colored BMI scale with a marker at the user's value. */
export function BmiGauge({ value, scheme, label }: { value: number; scheme: BmiScheme; label: string }) {
  const bands = BMI_BANDS[scheme];
  const ticks = bands.slice(1).map((b) => b.min);
  const at = pct(value);
  return (
    <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="mb-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Where your BMI falls</p>
      <div className="relative mx-3 pb-6 pt-9">
        <div
          role="img"
          aria-label={`BMI ${value.toFixed(1)} on a scale from ${SCALE_MIN} to ${SCALE_MAX}: ${label}`}
          className="relative h-3 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
        >
          {bands.map((b) => {
            const start = pct(Math.max(b.min, SCALE_MIN));
            const end = pct(b.max ?? SCALE_MAX);
            return <div key={b.id} className={cn("absolute inset-y-0", BAND_COLOR[b.id])} style={{ left: `${start}%`, width: `${Math.max(0, end - start)}%` }} />;
          })}
        </div>
        <div className="absolute top-0 -translate-x-1/2 text-center" style={{ left: `${at}%` }}>
          <span className="block whitespace-nowrap rounded-md bg-zinc-900 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-white dark:bg-white dark:text-zinc-900">{value.toFixed(1)}</span>
          <span aria-hidden className="mx-auto block size-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-zinc-900 dark:border-t-white" />
        </div>
        {ticks.map((t) => (
          <span key={t} className="absolute bottom-0 -translate-x-1/2 text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400" style={{ left: `${pct(t)}%` }}>
            {t}
          </span>
        ))}
      </div>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
        {bands.map((b) => (
          <li key={b.id} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 shrink-0 rounded-sm", BAND_COLOR[b.id])} />
            {b.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
