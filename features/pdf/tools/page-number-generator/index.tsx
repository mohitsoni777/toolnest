"use client";

import { useState } from "react";
import { Hash } from "lucide-react";
import { Alert, Button, Card } from "@/components/ui";
import { FieldsForm, bool, num, str, type FieldDef, type Values } from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { baseName, sanitizeFilename } from "@/lib/files";
import { FontPicker, type CustomFont } from "@/features/pdf/_shared/pdf-p0-1/font-picker";
import { isFontChoice } from "@/features/pdf/_shared/pdf-p0-1/fonts";
import { LivePreview } from "@/features/pdf/_shared/pdf-p0-1/live-preview";
import { loadEditablePdf, pdfBlob, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { pagesLabel } from "@/features/pdf/_shared/pdf-p0-1/ranges";
import { ActionRow, JobStatus, PdfFileGate, ResultPanel, type OutputFile } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { usePdfFile, type LoadedPdf } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { numberingPlan, type Align, type NumberFormat, type NumberStyle } from "./logic";
import { DEFAULT_SETTINGS, settingsProblem, stampPageNumbers, type NumberSettings } from "./stamp-numbers";

const fields: FieldDef[] = [
  {
    type: "segmented",
    key: "position",
    label: "Position",
    default: "bottom",
    options: [
      { value: "top", label: "Header" },
      { value: "bottom", label: "Footer" },
    ],
  },
  {
    type: "select",
    key: "align",
    label: "Alignment",
    default: "center",
    options: [
      { value: "left", label: "Left" },
      { value: "center", label: "Center" },
      { value: "right", label: "Right" },
      { value: "outside", label: "Outside edge (book, mirrored)" },
      { value: "inside", label: "Inside edge (book, mirrored)" },
    ],
  },
  {
    type: "select",
    key: "format",
    label: "Format",
    default: "page-n-of-total",
    options: [
      { value: "n", label: "1" },
      { value: "page-n", label: "Page 1" },
      { value: "page-n-of-total", label: "Page 1 of 12" },
      { value: "n-of-total", label: "1 of 12" },
      { value: "n-slash-total", label: "1 / 12" },
      { value: "dash-n", label: "- 1 -" },
      { value: "custom", label: "Custom label…" },
    ],
  },
  {
    type: "select",
    key: "style",
    label: "Number style",
    default: "arabic",
    options: [
      { value: "arabic", label: "1, 2, 3" },
      { value: "roman-lower", label: "i, ii, iii" },
      { value: "roman-upper", label: "I, II, III" },
      { value: "alpha-lower", label: "a, b, c" },
      { value: "alpha-upper", label: "A, B, C" },
    ],
  },
  {
    type: "text",
    key: "template",
    label: "Custom label",
    default: "Page {n} of {total}",
    hint: "{n} is the page number and {total} the last number, e.g. Section A – {n}.",
    width: "full",
    showIf: (v) => v.format === "custom",
  },
  { type: "number", key: "start", label: "First number", default: 1, min: 0, step: 1 },
  { type: "text", key: "pages", label: "Pages to number", default: "", placeholder: "All pages", optional: true, hint: "e.g. 2- to skip a cover page" },
  { type: "number", key: "size", label: "Font size", default: 11, min: 4, max: 96, suffix: "pt" },
  { type: "color", key: "color", label: "Color", default: "#333333" },
  { type: "number", key: "marginMm", label: "Distance from the edge", default: 12, min: 0, max: 100, step: 1, suffix: "mm" },
  { type: "toggle", key: "background", label: "White box behind the number", hint: "Keeps numbers readable on dark or scanned pages.", default: false },
];

const STYLES: NumberStyle[] = ["arabic", "roman-lower", "roman-upper", "alpha-lower", "alpha-upper"];
const FORMATS: NumberFormat[] = ["n", "page-n", "page-n-of-total", "n-of-total", "n-slash-total", "dash-n", "custom"];
const ALIGNS: Align[] = ["left", "center", "right", "outside", "inside"];

function toSettings(v: Values): NumberSettings {
  const pick = <T extends string>(key: string, list: readonly T[], fallback: T): T => {
    const x = str(v, key);
    return (list as readonly string[]).includes(x) ? (x as T) : fallback;
  };
  const font = str(v, "font");
  return {
    position: str(v, "position") === "top" ? "top" : "bottom",
    align: pick("align", ALIGNS, DEFAULT_SETTINGS.align),
    format: pick("format", FORMATS, DEFAULT_SETTINGS.format),
    template: str(v, "template", DEFAULT_SETTINGS.template),
    style: pick("style", STYLES, DEFAULT_SETTINGS.style),
    start: num(v, "start", Number.NaN),
    pages: str(v, "pages"),
    font: isFontChoice(font) ? font : DEFAULT_SETTINGS.font,
    size: num(v, "size", Number.NaN),
    color: str(v, "color", DEFAULT_SETTINGS.color),
    marginMm: num(v, "marginMm", Number.NaN),
    background: bool(v, "background"),
  };
}

const DEFAULT_VALUES: Values = { ...DEFAULT_SETTINGS };

function NumbersBody({ loaded }: { loaded: LoadedPdf }) {
  const job = useJob();
  const n = loaded.numPages;
  const [values, setValues] = useLocalStorageState<Values>("pdf-page-numbers:settings", DEFAULT_VALUES);
  const v = { ...DEFAULT_VALUES, ...values };
  const s = toSettings(v);
  const [customFont, setCustomFont] = useState<CustomFont | null>(null);
  const [page, setPage] = useState(0);
  const [outputs, setOutputs] = useState<OutputFile[]>([]);
  const problem = Number.isNaN(s.start) ? "Enter the first number." : settingsProblem(s, n);
  const fontMissing = s.font === "custom" && !customFont ? "Upload the font file to use, or pick a built-in font." : null;
  let numberedHere = true;
  try {
    numberedHere = numberingPlan(n, s.pages, Number.isNaN(s.start) ? 1 : s.start).items.some((it) => it.index === page);
  } catch {
    numberedHere = false;
  }
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";

  const update = (k: string, val: unknown) => {
    setValues((p) => ({ ...DEFAULT_VALUES, ...p, [k]: val }));
    setOutputs([]);
  };

  const run = async () => {
    setOutputs([]);
    const settings = s;
    const fontBytes = customFont?.bytes ?? null;
    const files = await job.run(async ({ progress }) => {
      progress(10, "Reading the PDF");
      const doc = await loadEditablePdf(loaded.bytes);
      progress(40, "Adding numbers");
      const count = await stampPageNumbers(doc, settings, { customFont: fontBytes, totalPages: n });
      progress(75, "Saving");
      return [{ name: `${base}-numbered.pdf`, blob: pdfBlob(await savePdf(doc)), note: `${pagesLabel(count)} numbered` }];
    });
    if (files) setOutputs(files);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-4">
          <FieldsForm fields={fields} values={v} onChange={update} />
          <FontPicker
            value={s.font}
            onChange={(f) => update("font", f)}
            font={customFont}
            onFont={(f) => {
              setCustomFont(f);
              setOutputs([]);
            }}
          />
        </Card>
        <Card>
          <LivePreview
            bytes={loaded.bytes}
            numPages={n}
            page={page}
            onPage={setPage}
            version={`${JSON.stringify(s)}|${customFont?.name ?? ""}|${customFont?.bytes.length ?? 0}`}
            apply={async (doc, _p, index) => {
              if (problem) throw new Error(problem);
              if (fontMissing) throw new Error(fontMissing);
              await stampPageNumbers(doc, s, { customFont: customFont?.bytes ?? null, totalPages: n, previewIndex: index });
            }}
          />
          {!numberedHere && !problem && <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">This page is not in the pages to number.</p>}
        </Card>
      </div>

      {problem || fontMissing ? <Alert tone="warning">{problem ?? fontMissing}</Alert> : null}
      <ActionRow>
        <Button icon={<Hash />} onClick={run} loading={job.busy} disabled={Boolean(problem || fontMissing) || job.busy}>
          Add page numbers
        </Button>
      </ActionRow>
      <JobStatus job={job} />
      <ResultPanel files={outputs} />
    </div>
  );
}

export default function PageNumberGenerator() {
  const pdf = usePdfFile({ thumbnails: false });
  return (
    <PdfFileGate pdf={pdf} action="numbered" dropHint="Add page numbers in the header or footer, with a live preview.">
      {(loaded) => <NumbersBody loaded={loaded} />}
    </PdfFileGate>
  );
}
