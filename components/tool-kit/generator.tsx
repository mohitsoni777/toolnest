"use client";

import { Fragment, useMemo, useState, type ReactNode } from "react";
import { FileDown, Printer, RotateCcw } from "lucide-react";
import { Alert, Button, Card, CopyButton, DownloadButton } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { useAfterMount } from "@/hooks/useClient";
import { blocksToHtml, blocksToMarkdown, blocksToText, type DocBlock } from "@/lib/doc-blocks";
import { downloadWord, htmlDocument, printHtml } from "@/lib/doc-export";
import { blocksToPdf } from "@/lib/pdf";
import { cn } from "@/lib/cn";
import { FieldsForm, defaultValues, fillToday, firstMissing, type FieldDef, type Values } from "./fields";

export type GeneratedDoc =
  | { kind: "document"; title: string; blocks: DocBlock[] }
  | { kind: "text"; title?: string; text: string; mono?: boolean };

export type ExportKind = "copy" | "txt" | "md" | "html" | "doc" | "pdf" | "print";

export interface GeneratorToolProps {
  fields: FieldDef[];
  /** Pure function of the inputs. */
  generate: (values: Values) => GeneratedDoc;
  storageKey?: string;
  /** File name without extension. */
  filename?: string | ((values: Values) => string);
  exports?: ExportKind[];
  columns?: 1 | 2;
  previewTitle?: string;
  /** Note under the preview, e.g. a legal disclaimer. */
  disclaimer?: ReactNode;
}

function BlockView({ b }: { b: DocBlock }) {
  switch (b.type) {
    case "h1": return <h3 className="mb-3 text-xl font-semibold text-zinc-900">{b.text}</h3>;
    case "h2": return <h4 className="mb-1.5 mt-4 text-base font-semibold text-zinc-900">{b.text}</h4>;
    case "h3": return <h5 className="mb-1 mt-3 text-sm font-semibold text-zinc-900">{b.text}</h5>;
    case "p": return <p className="mb-2.5 whitespace-pre-line text-sm leading-relaxed text-zinc-800">{b.text}</p>;
    case "small": return <p className="mb-2 whitespace-pre-line text-xs leading-relaxed text-zinc-500">{b.text}</p>;
    case "li": return <li className="ml-5 list-disc text-sm leading-relaxed text-zinc-800">{b.text}</li>;
    case "kv": return <p className="mb-1 text-sm text-zinc-800"><strong>{b.label}:</strong> {b.value}</p>;
    case "hr": return <hr className="my-4 border-zinc-200" />;
    case "spacer": return <div style={{ height: b.size ?? 12 }} />;
  }
}

export function GeneratorTool({
  fields,
  generate,
  storageKey,
  filename = "document",
  exports = ["copy", "doc", "pdf", "print"],
  columns = 2,
  previewTitle = "Preview",
  disclaimer,
}: GeneratorToolProps) {
  const defaults = useMemo(() => defaultValues(fields), [fields]);
  const [stored, setStored, resetStored] = useLocalStorageState<Values>(`gen:${storageKey ?? "none"}`, defaults);
  const [local, setLocal] = useState<Values>(defaults);
  const values = storageKey ? { ...defaults, ...stored } : local;
  const setValues = (fn: (v: Values) => Values) => (storageKey ? setStored((p) => fn({ ...defaults, ...p })) : setLocal(fn));
  const hasToday = fields.some((f) => f.type === "date" && f.default === "today");
  useAfterMount(() => {
    if (hasToday) setValues((v) => fillToday(fields, v));
  });

  const missing = firstMissing(fields, values);
  const valuesKey = JSON.stringify(values);
  const doc = useMemo<GeneratedDoc | { error: string } | null>(() => {
    if (missing) return null;
    try {
      return generate(JSON.parse(valuesKey) as Values);
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Could not generate with these inputs." };
    }
  }, [valuesKey, missing, generate]);

  const name = typeof filename === "function" ? filename(values) : filename;
  const ok = doc && !("error" in doc) ? doc : null;
  const title = ok ? (ok.kind === "document" ? ok.title : ok.title ?? name) : name;
  const asText = () => (ok ? (ok.kind === "document" ? blocksToText(ok.blocks) : ok.text) : "");
  const asHtml = () =>
    ok ? (ok.kind === "document" ? blocksToHtml(ok.blocks) : `<pre style="white-space:pre-wrap;font-family:inherit">${asText().replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>`) : "";
  const asBlocks = (): DocBlock[] =>
    ok ? (ok.kind === "document" ? ok.blocks : asText().split(/\n{2,}/).map((t) => ({ type: "p" as const, text: t }))) : [];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Card>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Details</h2>
          <Button size="sm" variant="ghost" icon={<RotateCcw />} onClick={() => (storageKey ? resetStored() : setLocal(defaults))}>
            Reset
          </Button>
        </div>
        <FieldsForm fields={fields} values={values} columns={columns} onChange={(k, val) => setValues((v) => ({ ...v, [k]: val }))} />
      </Card>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{previewTitle}</h2>
          {ok && (
            <div className="flex flex-wrap gap-1.5">
              {exports.includes("copy") && <CopyButton text={asText} />}
              {exports.includes("txt") && <DownloadButton label=".txt" filename={`${name}.txt`} text={asText} />}
              {exports.includes("md") && (
                <DownloadButton label=".md" filename={`${name}.md`} mime="text/markdown;charset=utf-8" text={() => (ok.kind === "document" ? blocksToMarkdown(ok.blocks) : ok.text)} />
              )}
              {exports.includes("html") && (
                <DownloadButton label=".html" filename={`${name}.html`} mime="text/html;charset=utf-8" text={() => htmlDocument(title, asHtml())} />
              )}
              {exports.includes("doc") && (
                <Button size="sm" variant="outline" icon={<FileDown />} onClick={() => downloadWord(title, asHtml(), `${name}.doc`)}>
                  Word
                </Button>
              )}
              {exports.includes("pdf") && (
                <DownloadButton
                  label="PDF"
                  filename={`${name}.pdf`}
                  getBlob={async () => {
                    const bytes = await blocksToPdf(asBlocks(), { title });
                    const copy = new Uint8Array(bytes.byteLength);
                    copy.set(bytes);
                    return new Blob([copy.buffer], { type: "application/pdf" });
                  }}
                />
              )}
              {exports.includes("print") && (
                <Button size="sm" variant="outline" icon={<Printer />} onClick={() => printHtml(title, asHtml())}>
                  Print
                </Button>
              )}
            </div>
          )}
        </div>
        {missing ? (
          <Alert tone="info">Fill in <strong>{missing}</strong> to see your {ok?.kind === "text" ? "text" : "document"}.</Alert>
        ) : doc && "error" in doc ? (
          <Alert tone="error">{doc.error}</Alert>
        ) : ok?.kind === "document" ? (
          <div data-nosnippet="" className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-700">
            {ok.blocks.map((b, i) => (
              <Fragment key={i}>
                <BlockView b={b} />
              </Fragment>
            ))}
          </div>
        ) : ok ? (
          <pre className={cn("whitespace-pre-wrap break-words rounded-xl border border-zinc-200 bg-white p-4 text-sm leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200", ok.mono && "font-mono text-[13px]")}>
            {ok.text}
          </pre>
        ) : null}
        {disclaimer && <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{disclaimer}</p>}
      </div>
    </div>
  );
}
