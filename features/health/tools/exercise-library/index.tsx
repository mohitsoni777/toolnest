"use client";

import { useId, useState } from "react";
import { Star } from "lucide-react";
import { Badge, Card, CopyButton, DownloadButton, EmptyState, Field, Input, Select, Switch, type BadgeTone } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { toCsv } from "@/lib/csv";
import { cn } from "@/lib/cn";
import { EQUIPMENT, EXERCISES, LEVELS, MUSCLE_GROUPS, type Exercise } from "../../_shared/health-p0-1/exercises";
import { ALL, exerciseCsvRows, exerciseList, filterExercises, toggleFavorite } from "./logic";

const NO_FAVORITES: string[] = [];

const LEVEL_TONE: Record<string, BadgeTone> = { Beginner: "green", Intermediate: "amber", Advanced: "red" };

const EQUIPMENT_OPTIONS = [ALL, ...EQUIPMENT].map((e) => ({ value: e, label: e === ALL ? "All equipment" : e }));
const LEVEL_OPTIONS = [ALL, ...LEVELS].map((l) => ({ value: l, label: l === ALL ? "All levels" : l }));
const KIND_OPTIONS = [ALL, "Compound", "Isolation", "Cardio"].map((k) => ({ value: k, label: k === ALL ? "All types" : k }));

function ExerciseCard({ e, favorite, onToggle }: { e: Exercise; favorite: boolean; onToggle: () => void }) {
  return (
    <li>
      <Card className="flex h-full flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{e.name}</h3>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">Targets: {e.primary.join(", ")}</p>
          </div>
          <button
            type="button"
            aria-pressed={favorite}
            aria-label={favorite ? `Remove ${e.name} from favorites` : `Add ${e.name} to favorites`}
            onClick={onToggle}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 dark:hover:bg-zinc-800"
          >
            <Star className={cn("size-4", favorite && "fill-amber-400 text-amber-500")} />
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="blue">{e.group}</Badge>
          <Badge>{e.equipment}</Badge>
          <Badge tone={LEVEL_TONE[e.level]}>{e.level}</Badge>
          <Badge>{e.kind}</Badge>
        </div>
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-zinc-800 dark:text-zinc-200">How to do it</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-zinc-600 dark:text-zinc-400">
            {e.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-zinc-700 dark:text-zinc-300">
            <span className="font-semibold">Tip:</span> {e.tip}
          </p>
          {e.secondary.length > 0 && <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Also works: {e.secondary.join(", ")}</p>}
        </details>
      </Card>
    </li>
  );
}

export default function ExerciseLibrary() {
  const id = useId();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState(ALL);
  const [equipment, setEquipment] = useState(ALL);
  const [level, setLevel] = useState(ALL);
  const [kind, setKind] = useState(ALL);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useLocalStorageState<string[]>("exercise-library:favorites", NO_FAVORITES);

  const shown = filterExercises(EXERCISES, { q, group, equipment, level, kind, favoritesOnly, favorites });
  const saved = EXERCISES.filter((e) => favorites.includes(e.id));
  const filtering = q.trim() !== "" || group !== ALL || equipment !== ALL || level !== ALL || kind !== ALL || favoritesOnly;

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <Field label="Search" htmlFor={`${id}-q`}>
          <Input id={`${id}-q`} type="search" placeholder="Name, muscle or equipment, e.g. glutes or dumbbell" value={q} onChange={(ev) => setQ(ev.target.value)} />
        </Field>
        <div role="group" aria-label="Muscle group" className="flex flex-wrap gap-1.5">
          {[ALL, ...MUSCLE_GROUPS].map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
                group === g
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
                  : "border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900",
              )}
            >
              {g}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Equipment" htmlFor={`${id}-eq`}>
            <Select id={`${id}-eq`} value={equipment} onChange={setEquipment} options={EQUIPMENT_OPTIONS} />
          </Field>
          <Field label="Level" htmlFor={`${id}-lv`}>
            <Select id={`${id}-lv`} value={level} onChange={setLevel} options={LEVEL_OPTIONS} />
          </Field>
          <Field label="Type" htmlFor={`${id}-kd`}>
            <Select id={`${id}-kd`} value={kind} onChange={setKind} options={KIND_OPTIONS} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Switch id={`${id}-fav`} checked={favoritesOnly} onChange={setFavoritesOnly} label={`Show only my favorites (${saved.length})`} />
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton text={() => exerciseList(saved)} label="Copy favorites" disabled={saved.length === 0} />
            <DownloadButton label="Favorites CSV" filename="favorite-exercises.csv" mime="text/csv;charset=utf-8" text={() => toCsv(exerciseCsvRows(saved))} disabled={saved.length === 0} />
          </div>
        </div>
      </Card>

      <p className="text-xs text-zinc-500 dark:text-zinc-400" aria-live="polite">
        {shown.length} of {EXERCISES.length} exercises{filtering ? " match your filters" : ""}. Tap the star to save one; favorites stay in this browser.
      </p>

      {shown.length === 0 ? (
        <EmptyState title="No exercises match" description="Try a different word, or clear the filters to see everything." />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((e) => (
            <ExerciseCard key={e.id} e={e} favorite={favorites.includes(e.id)} onToggle={() => setFavorites((f) => toggleFavorite(f, e.id))} />
          ))}
        </ul>
      )}

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        These are general technique cues for healthy adults, not medical advice. Start light, learn the movement, and stop if you feel sharp pain. Ready to turn exercises into a routine? Try the
        Workout Planner in this studio.
      </p>
    </div>
  );
}
