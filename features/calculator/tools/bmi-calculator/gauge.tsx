import { cn } from "@/lib/cn";
import { SCALES, type BandTone, type BmiScale } from "./logic";

const TONE_BG: Record<BandTone, string> = {
  blue: "bg-blue-500",
  sky: "bg-sky-400",
  emerald: "bg-emerald-500",
  amber: "bg-amber-400",
  orange: "bg-orange-500",
  red: "bg-red-500",
  rose: "bg-rose-700",
};

const SCALE_MIN = 15;
const SCALE_MAX = 40;

/** A colored bar of the BMI category bands with a marker at the reader's BMI. */
export function BmiGauge({ value, text, scale, bandLabel }: { value: number; text: string; scale: BmiScale; bandLabel: string }) {
  const { bands } = SCALES[scale];
  const clamp = (n: number) => Math.min(SCALE_MAX, Math.max(SCALE_MIN, n));
  const percent = (n: number) => ((clamp(n) - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;
  const marker = percent(value);
  const ticks = bands.map((b) => b.min).filter((t) => t > SCALE_MIN && t < SCALE_MAX);
  return (
    <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800" role="img" aria-label={`BMI ${text} on a scale from ${SCALE_MIN} to ${SCALE_MAX}: ${bandLabel}`}>
      <p className="mb-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Where your BMI falls</p>
      <div className="relative pb-6 pt-8">
        <div className="flex h-3 w-full overflow-hidden rounded-full">
          {bands.map((b) => {
            const start = percent(Math.max(b.min, SCALE_MIN));
            const end = percent(Math.min(b.max, SCALE_MAX));
            if (end <= start) return null;
            return <div key={b.label} className={cn("h-full", TONE_BG[b.tone])} style={{ width: `${end - start}%` }} title={b.label} />;
          })}
        </div>
        <div className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${marker}%` }}>
          <span className="rounded-md bg-zinc-900 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-white dark:bg-white dark:text-zinc-900">{text}</span>
          <span aria-hidden className="h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-zinc-900 dark:border-t-white" />
        </div>
        {ticks.map((t) => (
          <span key={t} aria-hidden className="absolute bottom-0 -translate-x-1/2 text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400" style={{ left: `${percent(t)}%` }}>
            {t}
          </span>
        ))}
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Colors show the {scale === "who" ? "WHO adult" : "Asia-Pacific"} bands from BMI {SCALE_MIN} to {SCALE_MAX}. The marker stops at the ends of the scale.
      </p>
    </div>
  );
}
