# ToolNest builder guide

You are building real, finished tools for ToolNest, a Next.js 16 site of free browser tools.
Read this whole file before writing code. Then study the six reference tools — they are the quality bar:

| Kind | Reference | Kit component |
|---|---|---|
| Calculator | `features/finance/tools/emi-calculator/` | `CalculatorTool` |
| Text transform | `features/text/tools/case-converter/` | `TextTool` |
| File processing | `features/pdf/tools/merge-pdf/` | `FileTool` |
| Image editing | `features/image/tools/image-resizer/` | `ImageTool` |
| Document generator | `features/legal/tools/nda-generator/` | `GeneratorTool` |
| Custom UI + checklist | `features/travel/tools/packing-checklist-generator/` | `FieldsForm` + `ChecklistTool` |

## 1. Rules (breaking these breaks other builders)

- **Only create or edit files inside the tool folders assigned to you** (`features/<studio>/tools/<slug>/`) and your batch's shared folder `features/<studio>/_shared/<batch-id>/` (create it only if several of your tools share code).
- **Never edit** anything in `components/`, `lib/`, `hooks/`, `types/`, `app/`, `scripts/`, `docs/`, `package.json`, `*.generated.*`, or another builder's folders. If the shared kit lacks something, build it locally in your tool or shared folder and mention it in your report.
- **Never run** `npm install`, `npm run build`, `npm run dev`, `next ...`, or any `git` command. Every library you may use is already installed (section 6).
- **Never import from another studio's `features/` folder.** Copy small logic if you need it.
- No placeholders: no TODOs, "coming soon", lorem ipsum, fake/random data shown as real results, or buttons that do nothing. If part of a spec is impossible in a browser, build the honest closest version and say what it can't do in the UI and in your report.

## 2. Anatomy of a tool

```
features/<studio>/tools/<slug>/
  meta.ts         # SEO + catalog data (server-safe, no React)
  index.tsx       # "use client"; default-export the tool component
  logic.ts        # pure functions (formulas, parsing, transforms) — no React, no DOM
  logic.test.ts   # node:test tests for logic.ts with known correct values
```

- `slug` = folder name, kebab-case, taken from the spec name (use the `slug` given in your assignment).
- `id` = the spec ID exactly (`"FIN-003"`). `studio` = studio slug (`"finance"`). `priority` from the spec.
- `index.tsx` default export must render without props.
- Put any non-trivial computation in `logic.ts` and test it. UI-only tools (e.g. a stopwatch) may skip `logic.ts`.

### meta.ts (validated by the check script)

```ts
import { defineTool } from "@/types/tool";
export default defineTool({
  id: "FIN-003", slug: "emi-calculator", studio: "finance",
  name: "EMI Calculator",                       // spec name, cleaned up
  title: "EMI Calculator – Monthly Loan EMI with Amortization Schedule", // optional, ≤ 65 chars
  description: "...",                           // 70–170 chars, unique, says what the user gets
  category: "Loan Calculator",                  // spec category
  priority: "P0",
  icon: "Landmark",                             // a lucide-react icon name that exists
  keywords: ["emi calculator", ...],            // 4–10 real search phrases
  intro: "...",                                 // ≥ 120 chars: what it is, who it's for, how it works
  howTo: ["...", "...", "..."],                 // 3–6 concrete steps for THIS tool's UI
  faq: [{ q: "...", a: "..." }, ...],           // 3–6 real questions; answers ≥ 40 chars, specific (formulas, limits, privacy)
  examples: [{ title, body }],                  // optional, a worked example with real numbers
  privacy: "local",                             // or "network" + networkNote
});
```

Write content a careful human expert would: accurate, specific, no hype ("best", "#1"), no keyword stuffing, American English. Never claim the tool does something it doesn't.

## 3. The tool kit (`@/components/tool-kit`, `@/components/ui`)

Read the source in `components/tool-kit/*.tsx` for full props. Summary:

**FieldDef** (used by most kit tools): `number` (min/max/step/prefix/suffix/optional/units), `select`, `segmented`, `text`, `textarea`, `date` (`default: "today"` fills after load), `time`, `toggle`, `slider`, `color`, `heading`. Any field accepts `width: "full"`, `hint`, and `showIf: (values) => boolean`. Read values with `num(v,"k")`, `numOrNull`, `str`, `bool`.

- **CalculatorTool** `{ fields, compute(values) => CalcResult, currency?: true | "INR", storageKey, formula? }`
  CalcResult: `outputs` (exactly one `highlight: true`; `format: number|integer|currency|percent|text`, `unit`, `hint`), `charts` (`donut`/`bar`/`line`), `table` (`columns`, `rows`), `notes`, `steps` (worked solution), `error` (input problem), `warning`. Required number fields must be filled before `compute` runs; return `{ error }` for invalid combinations.
- **TextTool** `{ transform(input, options) => string | TextResult, transformAsync?, options?: FieldDef[], sample, mono, storageKey, hideOutput?, renderExtra?, runLabel? }`. Use `hideOutput` + `TextResult.stats` / `renderExtra` for analysis tools (counters, readability).
- **FileTool** `{ accept, multiple, minFiles, options, process(files, options, { onProgress, signal, warn }) => FileResult[], actionLabel, describeFile?, reorderable?, renderOptionsExtra? }`. Throw `new Error("plain message")` for user-facing problems. For per-file batches use `processEachFile(files, ctx, fn)` from the kit so one bad file is skipped with a warning instead of failing the whole batch.
- **ImageTool** `{ options, render(img, options, canvas), formats?, multiple?, suffix }` — `render` sets `canvas.width/height` and draws; runs for preview and download.
- **GeneratorTool** `{ fields, generate(values) => GeneratedDoc, storageKey, filename, exports, disclaimer? }` — `GeneratedDoc` is `{ kind: "document", title, blocks: DocBlock[] }` (h1/h2/h3/p/small/li/kv/hr/spacer) or `{ kind: "text", text }`. Exports: copy, txt, md, html, doc (Word), pdf, print.
- **TableTool** `{ columns: ColumnDef[], initialRows?, storageKey, currency?, summary?(rows,cur) => CalcOutput[], charts?(rows) }` — editable rows, totals (`sum: true`), computed columns, CSV import/export, print, auto-saved. Use for trackers, planners, budgets, logs, inventories.
- **ItemsDocumentTool** — invoices, quotations, receipts, purchase orders, estimates, payslips: `{ storageKey, docTitle, fields, fromKeys, toKeys, metaKeys, footerKeys, columns: { hsn, unit, discount, tax }, taxMode: "simple" | "gst" (CGST+SGST or IGST via a boolean field `interState`), defaultCurrency, initialItems, itemLabel }` — editable line items with totals, PDF/Word/print/CSV export, auto-saved. Use it for every invoice-like tool and customize fields/columns to the tool.
- **ChecklistTool** `{ storageKey, groups: { title, items }[] }`. **ReferenceTool** `{ data, columns, searchKeys, filterKey? }`. **FlashcardTool** `{ storageKey, initialCards }`. **QuizTool** `{ makeQuestions: () => QuizQuestion[] }` (called on Start, may use randomness).
- **UI primitives**: `Button, Field, Input, NumberInput, Textarea, Select, Switch, Checkbox, Slider, Segmented, Card, SectionTitle, Badge, Alert, EmptyState, Progress, Spinner, Stat, StatGrid, SimpleTable, KeyValueList, CopyButton, DownloadButton, ActionBar, Dropzone, Tabs, CodeBlock, ColorField`. Charts: `@/components/charts` (`LineChart`, `BarChart`, `DonutChart`).
- **Helpers** (`@/lib/...`): `format` (formatNumber, formatCurrency, formatPercent, formatBytes, formatDuration, formatClock, parseNumber, round, CURRENCIES), `units` (UNIT_CATEGORIES, convertUnit, unitOptions), `download`, `clipboard`, `files` (loadImage, canvasToBlob, readAsText, baseName, replaceExt), `zip` (zipFiles, unzipFile), `csv` (toCsv, parseCsv), `pdf` (getPdfLib, getPdfjs, openPdf, renderPage, pdfThumbnails, extractPdfText, blocksToPdf, parsePageRanges), `doc-export` (downloadWord, printHtml, markdownToHtml, escapeHtml), `doc-blocks`, `text` (countWords, slugify, titleCase…), `random` (randomInt, shuffle, pick — crypto-secure), `storage`. Hooks: `useLocalStorageState`, `useIsClient`, `useAfterMount`, `useDebouncedValue`, `useInterval`, `useObjectUrl`.

Prefer a kit component when it fits; build a custom UI (from UI primitives) when the tool needs it (canvases, timers, editors, games, multi-step workspaces). Custom UIs must still look like the kit: `Card` surfaces, `Field` labels, zinc palette, `rounded-[10px]` controls, responsive (works at 375 px wide), dark mode via `dark:` classes.

## 4. React 19 + lint rules you must follow (the check enforces them)

The tool is **server-rendered at build time**, then hydrated:
- No `window`, `document`, `localStorage`, `navigator`, `matchMedia`, `Image`, canvas, etc. at module scope or during render. Use them in event handlers, effects, or `useAfterMount`.
- No `Date.now()`, `new Date()` for "now", `Math.random()`, `crypto.*` during render or in `useState` initializers (server/client mismatch). Do it in handlers or `useAfterMount(() => setX(...))`.
- Lint (`react-hooks` v7 / React Compiler) errors on:
  - calling `setState` synchronously in an effect body → derive the value during render instead, or set state in a handler, a `setTimeout`/promise callback, or `useAfterMount`;
  - reading/writing `ref.current` during render;
  - `useMemo`/`useCallback` deps that aren't plain identifiers (`[JSON.stringify(x)]` is an error — assign to a const first) and manual memoization the compiler can't preserve → usually just remove the `useMemo`; cheap work can run every render;
  - defining components inside components; mutating props/state;
  - `any` (`@typescript-eslint/no-explicit-any`) — use `unknown`, real types or generics.
- `"use client"` at the top of `index.tsx` (and any file with hooks).
- Don't use `next/dynamic`, `next/link`, `next/image` inside tools; use `import()` and plain `<a>`/`<img>` (add `// eslint-disable-next-line @next/next/no-img-element` for blob previews).

## 5. Performance

Anything heavy or not needed for the first render must be loaded on demand inside a handler/effect:
`const { PDFDocument } = await getPdfLib();` · `const QRCode = (await import("qrcode")).default;` · `const math = await import("mathjs");`
Never top-level-import: pdfjs-dist, @cantoo/pdf-lib, @zxing/library, jstat, tesseract.js, @huggingface/transformers, mathjs, algebrite, prettier, terser, csso, html-minifier-terser, sql-formatter, @faker-js/faker, mammoth, docx, read-excel-file, write-excel-file, heic2any, mediabunny, gifenc, gifuct-js, highlight.js, katex, compromise, exifr, piexifjs, utif2, qr-code-styling, jsbarcode. Types-only imports (`import type`) are fine.
For long work, report progress (`ctx.onProgress`) and keep the UI responsive (await between items).

## 6. Installed libraries you may use

pdf-lib (+ @pdf-lib/fontkit), @cantoo/pdf-lib (pdf-lib fork that can encrypt/decrypt: `PDFDocument.load(bytes, { password })`, `doc.encrypt({...})` — use it only for password tools), pdfjs-dist (use `lib/pdf`), @zxing/library (barcode/QR decoding), simple-statistics, jstat (distributions, p-values), json5, jsonrepair, suncalc (sunrise/sunset/moon), fflate, qrcode, jsqr, jsbarcode, qr-code-styling, tesseract.js (OCR; downloads language data → privacy "network"), marked, dompurify, turndown, diff, js-yaml, fast-xml-parser, papaparse, smol-toml, prettier (`prettier/standalone` + `prettier/plugins/*`), terser, csso, html-minifier-terser, sql-formatter, @noble/hashes, spark-md5, bcryptjs, otpauth, @zxcvbn-ts/core (+ language-common, language-en), uuid, nanoid, ulid, date-fns, @date-fns/tz, mathjs, algebrite, katex (CSS at `/vendor/katex/katex.min.css`; inject a `<link>` once on mount), chroma-js, decimal.js, to-words (Indian numbering words), browser-image-compression, heic2any, gifenc, gifuct-js, mediabunny (audio/video conversion via WebCodecs), exifr, piexifjs, utif2, react-easy-crop, @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities, fuse.js, read-excel-file, write-excel-file, docx, mammoth, html-to-image, highlight.js, libphonenumber-js, compromise, sentiment, stopword, franc-min, pluralize, change-case, @faker-js/faker, ajv, ajv-formats, jsonpath-plus, cron-parser, cronstrue, ip-address, punycode, he, jose, @peculiar/x509, signature_pad, react-colorful, wanakana, pinyin-pro, lucide-react. Machine-learning libraries (@huggingface/transformers, @mediapipe/*, onnxruntime) are **not** installed.
If a tool truly needs a library that isn't listed, build without it if at all possible, otherwise mark the tool Partial and name the library in your report.

## 7. Network, data and "AI"

- Default is fully local. Only call a network service when the tool's core value needs live data, and only these free, keyless, CORS-enabled APIs: exchange rates `https://api.frankfurter.app`, weather/geocoding `https://api.open-meteo.com` + `https://geocoding-api.open-meteo.com`, public holidays `https://date.nager.at/api/v3`, countries `https://restcountries.com/v3.1`, dictionary `https://api.dictionaryapi.dev`, DNS-over-HTTPS `https://cloudflare-dns.com/dns-query` (accept `application/dns-json`), Crossref `https://api.crossref.org`, OpenAlex `https://api.openalex.org`, Open Library `https://openlibrary.org`, Wikipedia REST `https://en.wikipedia.org/api/rest_v1`, your public IP `https://api.ipify.org?format=json`. Set `privacy: "network"` + a precise `networkNote`, handle errors and offline gracefully, and let users enter values manually as a fallback.
- No paid or keyed APIs, no scraping arbitrary websites (CORS blocks it anyway), no sending user data anywhere.
- Specs that sound like "AI" (writer, summarizer, suggester, analyzer): build deterministic, genuinely useful versions — templates with user inputs, rule-based analysis (readability formulas, keyword density, regex checks), curated option lists — and don't call them AI. Don't use machine-learning models (none are installed); find a deterministic approach or mark the tool Partial.
- Static reference data (unit tables, formulas, standard sizes, tax slabs, codes) may be embedded; cite the source/year in the FAQ or a note when values change over time (e.g. "Income tax slabs for FY 2026-27, verify with the official notification"). Never invent official data; when unsure, let users enter the rates themselves with sensible editable defaults.
- "Dashboard", "Workspace", "Tracker", "Studio" tools: build a working local workspace (entries saved in the browser, summaries, charts, export) — not an empty shell or a page of links.
- Things a browser can't do (send email/SMS, test a remote website's speed, read other sites): build the honest closest version (generate a `mailto:` link or message text; analyze pasted HTML; measure the user's own connection) and say so in the UI.

## 8. Quality checklist for every tool

1. Does exactly what the spec name and features describe (implement every listed feature that is possible in a browser).
2. Correct results — formulas verified against a known example; edge cases (0, negative, empty, huge, invalid) give clear messages, never NaN/Infinity/crash.
3. Clear labels with units, sensible defaults that produce a meaningful first result, helpful `hint`s.
4. Copy/download/export where users would want the result.
5. Works on mobile, keyboard accessible (labels on every control), dark mode.
6. `meta.ts` complete and specific; `logic.test.ts` covers the core logic.
7. `check-studio` passes for your tools.

## 9. Workflow

```bash
npx tsx scripts/progress.ts <studio> --p0                      # what's missing in the studio
npx tsx scripts/check-studio.ts <studio> --only a,b,c          # verify specific tools (gen, tsc, lint, tests, SSR, meta)
```
Build tools one after another. Write several files per step (a single Bash heredoc can create meta.ts, logic.ts, logic.test.ts and index.tsx together). Run the check after every 3–5 tools with `--only` listing those tools, fix everything it reports, and run it once more at the end with **all** your tools. Every step must show ✓.

Read the spec section for each tool (`docs/08_STANDARD_TOOLS/<file>`, search for the ID) before building it — it lists the features to include. `data/spec-catalog.json` is an automatic summary; the spec file wins if they disagree. If two spec entries are near-duplicates, still build both, each focused on its own wording (different defaults, emphasis or output).

## 10. Final report (your last message)

```
BATCH <batch-id> · <studio>
Built (N): <ID> <slug> — one-line description of what it does
Partial (N): <ID> <slug> — what is missing and why
Not built (N): <ID> — reason
Shared code: features/<studio>/_shared/<batch-id>/... (if any)
Kit notes: bugs or gaps you worked around (if any)
Final check: <paste the check-studio summary lines>
```
