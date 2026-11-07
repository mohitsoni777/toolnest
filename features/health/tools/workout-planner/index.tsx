"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus, Sparkles } from "lucide-react";
import {
  FieldsForm,
  TableTool,
  defaultValues,
  str,
  type CalcOutput,
  type CellValue,
  type ChartSpec,
  type ColumnDef,
  type FieldDef,
  type Row,
  type Values,
} from "@/components/tool-kit";
import { Alert, Button, Card, CopyButton, Field, Select, SimpleTable } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { randomId } from "@/lib/random";
import { EXERCISES, MUSCLE_GROUPS, getExercise, type Level } from "../../_shared/health-p0-1/exercises";
import { GOAL_LABELS, MODE_LABELS, buildPlan, type EquipmentMode, type PlanGoal, type PlanInput } from "../../_shared/health-p0-1/plan";
import {
  DAY_ORDER,
  buildPlanRows,
  planAsText,
  sessionMinutesByDay,
  setStatus,
  setsByDay,
  toRowData,
  volumeOf,
  weeklySetsByGroup,
} from "./logic";

const STORAGE_KEY = "workout-planner";
const ROWS_KEY = `table:${STORAGE_KEY}:rows`;

/** The plan new visitors see: a beginner full-body routine for building muscle. */
const DEFAULT_ROWS: Record<string, CellValue>[] = buildPlanRows({ goal: "muscle", days: 3, level: "Beginner", equipment: "gym", minutes: 60 }).map((r) => ({ ...r }));
/** Same ids the table gives its starting rows, so both views agree before anything is saved. */
const SEEDED: Row[] = DEFAULT_ROWS.map((r, i) => ({ id: `r${i + 1}`, ...r }));

const GENERATOR_FIELDS: FieldDef[] = [
  { type: "select", key: "goal", label: "Goal", default: "muscle", options: (Object.keys(GOAL_LABELS) as PlanGoal[]).map((g) => ({ value: g, label: GOAL_LABELS[g] })) },
  {
    type: "select",
    key: "equipment",
    label: "Equipment",
    default: "gym",
    options: (Object.keys(MODE_LABELS) as EquipmentMode[]).map((m) => ({ value: m, label: MODE_LABELS[m] })),
  },
  {
    type: "segmented",
    key: "days",
    label: "Training days per week",
    default: "3",
    options: ["2", "3", "4", "5", "6"].map((d) => ({ value: d, label: d })),
  },
  {
    type: "segmented",
    key: "level",
    label: "Experience",
    default: "Beginner",
    options: [
      { value: "Beginner", label: "Beginner" },
      { value: "Intermediate", label: "Intermediate" },
      { value: "Advanced", label: "Advanced" },
    ],
  },
  {
    type: "select",
    key: "minutes",
    label: "Time per session",
    default: "60",
    options: ["30", "45", "60", "75", "90"].map((m) => ({ value: m, label: `${m} minutes` })),
  },
];

const SETTINGS_DEFAULTS = defaultValues(GENERATOR_FIELDS);

const COLUMNS: ColumnDef[] = [
  { key: "day", label: "Day", type: "select", options: DAY_ORDER, default: "Mon", width: "5.5rem" },
  { key: "group", label: "Muscle group", type: "select", options: MUSCLE_GROUPS, default: "Chest", width: "8.5rem" },
  { key: "exercise", label: "Exercise", type: "text", placeholder: "Exercise name", width: "14rem" },
  { key: "sets", label: "Sets", type: "number", decimals: 0, sum: true, default: 3, width: "4.5rem" },
  { key: "reps", label: "Reps or time", type: "text", placeholder: "8-12", default: "8-12", width: "6.5rem" },
  { key: "weight", label: "Weight", type: "number", decimals: 1, placeholder: "kg / lb", width: "6rem" },
  { key: "rest", label: "Rest (s)", type: "number", decimals: 0, default: 60, width: "5rem" },
  { key: "volume", label: "Volume", type: "computed", computedFormat: "number", decimals: 0, compute: (r) => volumeOf(toRowData(r)) ?? "—", width: "6rem" },
  { key: "notes", label: "Notes", type: "text", placeholder: "Optional", width: "12rem" },
];

const EXERCISE_OPTIONS = MUSCLE_GROUPS.map((g) => ({
  group: g,
  options: EXERCISES.filter((e) => e.group === g).map((e) => ({ value: e.id, label: e.name })),
})).filter((g) => g.options.length > 0);

const DAY_OPTIONS = DAY_ORDER.map((d) => ({ value: d, label: d }));

function summary(rows: Row[]): CalcOutput[] {
  const data = rows.map(toRowData);
  const days = setsByDay(data);
  const minutes = sessionMinutesByDay(data);
  const avg = minutes.length ? Math.round(minutes.reduce((s, m) => s + m.minutes, 0) / minutes.length) : 0;
  return [
    { label: "Training days", value: days.length, format: "integer", unit: "per week" },
    { label: "Exercises", value: data.length, format: "integer" },
    { label: "Sets per week", value: days.reduce((s, d) => s + d.sets, 0), format: "integer", highlight: true },
    { label: "Average session", value: avg ? `${avg} min` : "—", format: "text", hint: "About 40 s per set plus rest, and a warm-up" },
  ];
}

function charts(rows: Row[]): ChartSpec[] {
  const data = rows.map(toRowData);
  const groups = weeklySetsByGroup(data);
  const days = setsByDay(data);
  const specs: ChartSpec[] = [];
  if (groups.length) specs.push({ type: "bar", title: "Weekly sets by muscle group", format: "number", data: groups.map((g) => ({ label: g.group, value: g.sets })) });
  if (days.length) specs.push({ type: "bar", title: "Sets per training day", format: "number", data: days.map((d) => ({ label: d.day, value: d.sets })) });
  return specs;
}

const TONE_CLASS = { low: "text-amber-700 dark:text-amber-400", ok: "text-emerald-700 dark:text-emerald-400", high: "text-red-700 dark:text-red-400" };

function renderExtra(rows: Row[]): ReactNode {
  const data = rows.map(toRowData);
  if (data.length === 0) return null;
  const groups = weeklySetsByGroup(data);
  const minutes = sessionMinutesByDay(data);
  const days = setsByDay(data);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <p className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Weekly sets per muscle group</p>
        <SimpleTable
          headers={["Muscle group", "Sets", "Guide"]}
          rows={groups.map((g) => {
            const st = setStatus(g.sets);
            return [g.group, g.sets, <span key={g.group} className={TONE_CLASS[st.tone]}>{st.label}</span>];
          })}
          align={["left", "right", "left"]}
          emptyText="Add exercises with a muscle group and sets."
        />
        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
          Rule of thumb: roughly 10 to 20 hard sets per muscle group per week is a solid range for building muscle, and fewer sets keep what you have. Core, full-body and cardio rows are not counted.
        </p>
      </Card>
      <Card>
        <p className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Your week</p>
        <SimpleTable
          headers={["Day", "Exercises", "Sets", "Est. time"]}
          rows={days.map((d) => [d.day, d.exercises, d.sets, `${minutes.find((m) => m.day === d.day)?.minutes ?? 0} min`])}
          align={["left", "right", "right", "right"]}
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <CopyButton text={() => planAsText(data)} label="Copy plan as text" />
        </div>
        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
          Progressive overload: when you can finish every set at the top of the rep range with good form, add a little weight or a rep next session. Enter your weights in kilograms or pounds, whichever you train with.
        </p>
      </Card>
    </div>
  );
}

function levelOf(v: Values): Level {
  const l = str(v, "level", "Beginner");
  return l === "Intermediate" || l === "Advanced" ? l : "Beginner";
}

export default function WorkoutPlanner() {
  const idBase = useId();
  const [settings, setSettings] = useLocalStorageState<Values>(`${STORAGE_KEY}:settings`, SETTINGS_DEFAULTS);
  const [rows, setRows] = useLocalStorageState<Row[]>(ROWS_KEY, SEEDED);
  const [message, setMessage] = useState<string | null>(null);
  const [pickId, setPickId] = useState("push-up");
  const [pickDay, setPickDay] = useState("Mon");
  const v: Values = { ...SETTINGS_DEFAULTS, ...settings };

  const generate = () => {
    if (rows.length > 0 && !window.confirm("Replace your current plan with a new one?")) return;
    const input: PlanInput = {
      goal: str(v, "goal", "muscle") as PlanGoal,
      equipment: str(v, "equipment", "gym") as EquipmentMode,
      days: Number(str(v, "days", "3")),
      level: levelOf(v),
      minutes: Number(str(v, "minutes", "60")),
    };
    const plan = buildPlan(input);
    setRows(plan.rows.map((r) => ({ id: `n${randomId(12)}`, day: r.day, group: r.group, exercise: r.exercise, sets: r.sets, reps: r.reps, weight: null, rest: r.rest, notes: r.notes })));
    setMessage(`${plan.split}: ${plan.sessions.map((s) => `${s.day} ${s.focus} (about ${s.minutes} min)`).join(", ")}.`);
  };

  const addExercise = () => {
    const ex = getExercise(pickId);
    if (!ex) return;
    const row: Row = {
      id: `n${randomId(12)}`,
      day: pickDay,
      group: ex.group,
      exercise: ex.name,
      sets: ex.kind === "Cardio" ? 1 : 3,
      reps: ex.timed ? "30-45 s" : "8-12",
      weight: null,
      rest: ex.kind === "Cardio" ? 30 : 60,
      notes: "",
    };
    setRows((prev) => [...prev, row]);
    setMessage(`Added ${ex.name} on ${pickDay}.`);
  };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <h2 className="mb-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Build a starter plan</h2>
        <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
          Choose your goal and schedule, and the planner picks exercises, sets, reps and rest for you. It fills the table below, where you can change anything.
        </p>
        <FieldsForm fields={GENERATOR_FIELDS} values={v} onChange={(k, val) => setSettings((p) => ({ ...SETTINGS_DEFAULTS, ...p, [k]: val }))} />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button icon={<Sparkles />} onClick={generate}>
            Build my plan
          </Button>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">This replaces the rows in the table. Your plan is saved in this browser.</p>
        </div>
        {message && (
          <Alert tone="success" className="mt-3">
            {message}
          </Alert>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Add an exercise from the library</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-end">
          <Field label="Exercise" htmlFor={`${idBase}-ex`}>
            <Select id={`${idBase}-ex`} value={pickId} onChange={setPickId} options={EXERCISE_OPTIONS} />
          </Field>
          <Field label="Day" htmlFor={`${idBase}-day`}>
            <Select id={`${idBase}-day`} value={pickDay} onChange={setPickDay} options={DAY_OPTIONS} />
          </Field>
          <Button variant="outline" icon={<Plus />} onClick={addExercise}>
            Add to plan
          </Button>
        </div>
        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
          Need technique tips? The Exercise Library explains how to do each movement. You can also type any exercise name straight into the table.
        </p>
      </Card>

      <TableTool
        storageKey={STORAGE_KEY}
        columns={COLUMNS}
        initialRows={DEFAULT_ROWS}
        addLabel="Add row"
        exportName="workout-plan"
        emptyText="No exercises yet. Build a plan above or add exercises one at a time."
        summary={summary}
        charts={charts}
        renderExtra={renderExtra}
      />
    </div>
  );
}
