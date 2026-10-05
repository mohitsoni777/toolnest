"use client";

import { useMemo } from "react";
import { Plus, Printer, RotateCcw, Trash2 } from "lucide-react";
import { Alert, Button, Card, Field, Select } from "@/components/ui";
import { DownloadButton } from "@/components/ui/actions";
import { inputClass } from "@/components/ui/input";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { useAfterMount } from "@/hooks/useClient";
import { CURRENCIES, formatCurrency, formatNumber } from "@/lib/format";
import { downloadWord, escapeHtml, printHtml } from "@/lib/doc-export";
import { randomId } from "@/lib/random";
import { toCsv } from "@/lib/csv";
import { cn } from "@/lib/cn";
import { FieldsForm, defaultValues, fillToday, type FieldDef, type Values } from "./fields";
import { computeTotals, gstSplit, type LineItem } from "./items-math";

export type { LineItem };

export interface ItemsDocumentToolProps {
  storageKey: string;
  /** "Invoice", "Quotation", "Purchase Order", "Receipt"… */
  docTitle: string;
  /** All form fields: sender, recipient, document meta, notes. */
  fields: FieldDef[];
  /** Field keys printed in the sender block, in order. */
  fromKeys: string[];
  /** Field keys printed in the recipient block. */
  toKeys: string[];
  toLabel?: string;
  /** Field keys printed as "Label: value" at the top right (number, dates…). The first one is used in the file name. */
  metaKeys: string[];
  /** Optional line columns. */
  columns?: { hsn?: boolean; unit?: boolean; discount?: boolean; tax?: boolean };
  /** "gst" shows CGST+SGST, or IGST when the boolean field `interState` is on. */
  taxMode?: "simple" | "gst";
  defaultCurrency?: string;
  /** Field keys printed under the totals (notes, terms, bank details). */
  footerKeys?: string[];
  initialItems?: Omit<LineItem, "id">[];
  filenamePrefix?: string;
  /** Header of the description column, e.g. "Service". */
  itemLabel?: string;
}

export function ItemsDocumentTool({
  storageKey,
  docTitle,
  fields,
  fromKeys,
  toKeys,
  toLabel = "Bill to",
  metaKeys,
  columns = { tax: true },
  taxMode = "simple",
  defaultCurrency = "USD",
  footerKeys = [],
  initialItems,
  filenamePrefix,
  itemLabel = "Description",
}: ItemsDocumentToolProps) {
  const defaults = useMemo(() => defaultValues(fields), [fields]);
  const seeded = useMemo<LineItem[]>(
    () => (initialItems ?? [{ description: "", qty: 1, rate: null }]).map((it, i) => ({ id: `s${i}`, ...it })),
    [initialItems],
  );
  const [values, setValues, resetValues] = useLocalStorageState<Values>(`items:${storageKey}:fields`, defaults);
  const [items, setItems, resetItems] = useLocalStorageState<LineItem[]>(`items:${storageKey}:lines`, seeded);
  const [currency, setCurrency] = useLocalStorageState<string>(`items:${storageKey}:currency`, defaultCurrency);
  const v = { ...defaults, ...values };
  const hasToday = fields.some((f) => f.type === "date" && f.default === "today");
  useAfterMount(() => {
    if (hasToday) setValues((p) => fillToday(fields, { ...defaults, ...p }));
  });

  const totals = computeTotals(items);
  const taxRows = taxMode === "gst" ? gstSplit(totals.tax, Boolean(v.interState)) : totals.tax > 0 ? [{ label: "Tax", value: totals.tax }] : [];
  const money = (n: number) => formatCurrency(n, currency);
  const label = (key: string) => {
    const f = fields.find((x) => x.key === key);
    return f && f.type !== "heading" ? f.label : key;
  };
  const val = (key: string) => {
    const raw = v[key];
    return typeof raw === "boolean" ? (raw ? "Yes" : "No") : raw === null || raw === undefined ? "" : String(raw);
  };
  const filled = items.filter((it) => it.description.trim() || it.rate);
  const fileBase = `${filenamePrefix ?? docTitle.toLowerCase().replace(/\s+/g, "-")}${val(metaKeys[0]) ? `-${val(metaKeys[0]).replace(/[^\w-]+/g, "")}` : ""}`;

  const update = (id: string, patch: Partial<LineItem>) => setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const numCell = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));
  const toNum = (s: string) => (s.trim() === "" ? null : Number(s));

  const headers = ["#", itemLabel, ...(columns.hsn ? ["HSN/SAC"] : []), "Qty", ...(columns.unit ? ["Unit"] : []), "Rate", ...(columns.discount ? ["Disc %"] : []), ...(columns.tax ? ["Tax %"] : []), "Amount"];
  const rowCells = (it: LineItem, i: number, fmtMoney: (n: number) => string) => [
    String(i + 1),
    it.description,
    ...(columns.hsn ? [it.hsn ?? ""] : []),
    formatNumber(it.qty ?? 0),
    ...(columns.unit ? [it.unit ?? ""] : []),
    fmtMoney(it.rate ?? 0),
    ...(columns.discount ? [formatNumber(it.discount ?? 0)] : []),
    ...(columns.tax ? [formatNumber(it.tax ?? 0)] : []),
    fmtMoney(totals.lines[items.indexOf(it)]?.amount ?? 0),
  ];
  const isNumericCol = (i: number) => i === 0 ? false : headers[i] !== itemLabel && headers[i] !== "HSN/SAC" && headers[i] !== "Unit";
  const summary = (fmtMoney: (n: number) => string): [string, string, boolean][] => [
    ["Subtotal", fmtMoney(totals.subtotal), false],
    ...(totals.discount ? ([["Discount", `-${fmtMoney(totals.discount)}`, false]] as [string, string, boolean][]) : []),
    ...taxRows.map((t) => [t.label, fmtMoney(t.value), false] as [string, string, boolean]),
    [`Total (${currency})`, fmtMoney(totals.total), true],
  ];

  const docHtml = () => {
    const block = (keys: string[]) => keys.map(val).filter(Boolean).map((x) => escapeHtml(x).replace(/\n/g, "<br>")).join("<br>");
    const rows = filled
      .map((it, i) => `<tr>${rowCells(it, i, money).map((c, ci) => `<td style="text-align:${isNumericCol(ci) ? "right" : "left"}">${escapeHtml(c)}</td>`).join("")}</tr>`)
      .join("");
    return `
      <table style="border:none;margin:0 0 18px"><tr>
        <td style="border:none;vertical-align:top;padding:0"><h1 style="margin:0 0 6px">${escapeHtml(docTitle)}</h1><div>${block(fromKeys)}</div></td>
        <td style="border:none;vertical-align:top;text-align:right;padding:0">${metaKeys.filter((k) => val(k)).map((k) => `<div><span class="muted">${escapeHtml(label(k))}:</span> ${escapeHtml(val(k))}</div>`).join("")}</td>
      </tr></table>
      <p class="muted" style="margin:0">${escapeHtml(toLabel)}</p><p style="margin-top:2px">${block(toKeys)}</p>
      <table><thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>
      <table style="width:auto;margin-left:auto">${summary(money).map(([a, b, strong]) => `<tr><td>${strong ? `<strong>${escapeHtml(a)}</strong>` : escapeHtml(a)}</td><td style="text-align:right">${strong ? `<strong>${escapeHtml(b)}</strong>` : escapeHtml(b)}</td></tr>`).join("")}</table>
      ${footerKeys.filter((k) => val(k)).map((k) => `<h3>${escapeHtml(label(k))}</h3><p>${escapeHtml(val(k)).replace(/\n/g, "<br>")}</p>`).join("")}`;
  };

  const pdf = async (): Promise<Blob> => {
    const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
    const doc = await PDFDocument.create();
    doc.setTitle(`${docTitle} ${val(metaKeys[0])}`.trim());
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    type Font = typeof font;
    const [W, H, M] = [595.28, 841.89, 48];
    const ink = rgb(0.12, 0.12, 0.12);
    const muted = rgb(0.45, 0.45, 0.45);
    let page = doc.addPage([W, H]);
    // Standard PDF fonts only cover Latin-1, so spell out the rupee sign.
    const safe = (s: string) => s.replace(/₹/g, "Rs. ").replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF€]/g, "?");
    const moneyPdf = (n: number) => safe(money(n));
    const drawL = (s: string, x: number, y: number, size = 9.5, f: Font = font, color = ink) => page.drawText(safe(s), { x, y, size, font: f, color });
    const drawR = (s: string, xRight: number, y: number, size = 9.5, f: Font = font) => {
      const t = safe(s);
      page.drawText(t, { x: xRight - f.widthOfTextAtSize(t, size), y, size, font: f, color: ink });
    };
    const wrap = (s: string, width: number, size = 9.5, f: Font = font) => {
      const out: string[] = [];
      for (const para of safe(s).split("\n")) {
        let line = "";
        for (const word of para.split(/\s+/)) {
          const t = line ? `${line} ${word}` : word;
          if (f.widthOfTextAtSize(t, size) > width && line) {
            out.push(line);
            line = word;
          } else line = t;
        }
        out.push(line);
      }
      return out;
    };

    // Header: title + sender on the left, meta on the right.
    let y = H - M - 14;
    drawL(docTitle.toUpperCase(), M, y, 20, bold);
    let metaY = y + 4;
    for (const k of metaKeys.filter((key) => val(key))) {
      drawR(`${label(k)}: ${val(k)}`, W - M, metaY, 9.5);
      metaY -= 14;
    }
    y -= 24;
    for (const line of fromKeys.map(val).filter(Boolean).flatMap((s) => wrap(s, 280))) {
      drawL(line, M, y);
      y -= 13;
    }
    y = Math.min(y, metaY) - 14;
    drawL(toLabel.toUpperCase(), M, y, 8.5, bold, muted);
    y -= 13;
    for (const line of toKeys.map(val).filter(Boolean).flatMap((s) => wrap(s, 300))) {
      drawL(line, M, y);
      y -= 13;
    }
    y -= 14;

    // Items table.
    const widths: number[] = headers.map((h) => (h === "#" ? 22 : h === itemLabel ? 0 : h === "Amount" ? 84 : h === "Rate" ? 72 : h === "HSN/SAC" ? 56 : 42));
    widths[1] = W - 2 * M - widths.reduce((s, w) => s + w, 0);
    const drawRow = (cells: string[], f: Font, shade: boolean) => {
      const desc = wrap(cells[1], widths[1] - 8, 9.5, f);
      const h = Math.max(1, desc.length) * 12 + 8;
      if (y - h < M) {
        page = doc.addPage([W, H]);
        y = H - M;
      }
      if (shade) page.drawRectangle({ x: M, y: y - h + 10, width: W - 2 * M, height: h, color: rgb(0.95, 0.95, 0.96) });
      let x = M;
      cells.forEach((c, i) => {
        if (i === 1) desc.forEach((dl, li) => drawL(dl, x + 4, y - li * 12, 9.5, f));
        else if (isNumericCol(i)) drawR(c, x + widths[i] - 4, y, 9.5, f);
        else drawL(c, x + 4, y, 9.5, f);
        x += widths[i];
      });
      y -= h;
    };
    drawRow(headers, bold, true);
    filled.forEach((it, i) => drawRow(rowCells(it, i, moneyPdf), font, false));

    // Totals.
    y -= 6;
    for (const [a, b, strong] of summary(moneyPdf)) {
      if (y - 16 < M) {
        page = doc.addPage([W, H]);
        y = H - M;
      }
      if (strong) page.drawLine({ start: { x: W - M - 220, y: y + 12 }, end: { x: W - M, y: y + 12 }, thickness: 0.6, color: rgb(0.75, 0.75, 0.75) });
      drawL(a, W - M - 220, y, 10, strong ? bold : font);
      drawR(b, W - M, y, 10, strong ? bold : font);
      y -= 16;
    }

    // Notes, terms, bank details.
    y -= 8;
    for (const k of footerKeys.filter((key) => val(key))) {
      const lines = wrap(val(k), W - 2 * M);
      if (y - 14 - lines.length * 13 < M) {
        page = doc.addPage([W, H]);
        y = H - M;
      }
      drawL(label(k), M, y, 10, bold);
      y -= 14;
      for (const line of lines) {
        drawL(line, M, y);
        y -= 13;
      }
      y -= 6;
    }
    const bytes = await doc.save();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return new Blob([copy.buffer], { type: "application/pdf" });
  };

  const csv = () => toCsv([headers.slice(1), ...filled.map((it, i) => rowCells(it, i, (n) => n.toFixed(2)).slice(1))]);
  const cellInput = cn(inputClass, "h-9 px-2");

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <Card>
          <FieldsForm fields={fields} values={v} onChange={(k, x) => setValues((p) => ({ ...defaults, ...p, [k]: x }))} />
        </Card>
        <Card className="flex flex-col gap-3 self-start">
          <Field label="Currency">
            <Select value={currency} onChange={setCurrency} options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))} />
          </Field>
          <dl className="flex flex-col gap-1 text-sm">
            {summary(money).map(([a, b, strong]) => (
              <div key={a} className={cn("flex justify-between gap-3", strong && "mt-1 border-t border-zinc-200 pt-2 text-base font-semibold dark:border-zinc-800")}>
                <dt className={cn(!strong && "text-zinc-500 dark:text-zinc-400")}>{a}</dt>
                <dd className="tabular-nums">{b}</dd>
              </div>
            ))}
          </dl>
          <DownloadButton variant="primary" size="md" label="Download PDF" filename={`${fileBase}.pdf`} getBlob={pdf} disabled={filled.length === 0} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" icon={<Printer />} disabled={filled.length === 0} onClick={() => printHtml(docTitle, docHtml())}>Print</Button>
            <Button size="sm" variant="outline" disabled={filled.length === 0} onClick={() => downloadWord(docTitle, docHtml(), `${fileBase}.doc`)}>Word</Button>
            <DownloadButton label="CSV" filename={`${fileBase}-items.csv`} mime="text/csv;charset=utf-8" text={csv} disabled={filled.length === 0} />
          </div>
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw />}
            onClick={() => {
              if (window.confirm(`Clear this ${docTitle.toLowerCase()} and start a new one?`)) {
                resetValues();
                resetItems();
              }
            }}
          >
            New {docTitle.toLowerCase()}
          </Button>
        </Card>
      </div>

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-zinc-50 text-xs text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
              <tr>
                <th className="px-2 py-2 text-left font-semibold">{itemLabel}</th>
                {columns.hsn && <th className="w-28 px-2 py-2 text-left font-semibold">HSN/SAC</th>}
                <th className="w-20 px-2 py-2 text-right font-semibold">Qty</th>
                {columns.unit && <th className="w-20 px-2 py-2 text-left font-semibold">Unit</th>}
                <th className="w-28 px-2 py-2 text-right font-semibold">Rate</th>
                {columns.discount && <th className="w-20 px-2 py-2 text-right font-semibold">Disc %</th>}
                {columns.tax && <th className="w-20 px-2 py-2 text-right font-semibold">Tax %</th>}
                <th className="w-32 px-2 py-2 text-right font-semibold">Amount</th>
                <th className="w-10"><span className="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={it.id} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="px-2 py-1.5"><input aria-label={`${itemLabel}, line ${i + 1}`} className={cellInput} value={it.description} placeholder="Item or service" onChange={(e) => update(it.id, { description: e.target.value })} /></td>
                  {columns.hsn && <td className="px-2 py-1.5"><input aria-label={`HSN/SAC, line ${i + 1}`} className={cellInput} value={it.hsn ?? ""} onChange={(e) => update(it.id, { hsn: e.target.value })} /></td>}
                  <td className="px-2 py-1.5"><input aria-label={`Quantity, line ${i + 1}`} type="number" step="any" className={cn(cellInput, "text-right")} value={numCell(it.qty)} onChange={(e) => update(it.id, { qty: toNum(e.target.value) })} /></td>
                  {columns.unit && <td className="px-2 py-1.5"><input aria-label={`Unit, line ${i + 1}`} className={cellInput} value={it.unit ?? ""} placeholder="pcs" onChange={(e) => update(it.id, { unit: e.target.value })} /></td>}
                  <td className="px-2 py-1.5"><input aria-label={`Rate, line ${i + 1}`} type="number" step="any" className={cn(cellInput, "text-right")} value={numCell(it.rate)} onChange={(e) => update(it.id, { rate: toNum(e.target.value) })} /></td>
                  {columns.discount && <td className="px-2 py-1.5"><input aria-label={`Discount percent, line ${i + 1}`} type="number" step="any" className={cn(cellInput, "text-right")} value={numCell(it.discount)} onChange={(e) => update(it.id, { discount: toNum(e.target.value) })} /></td>}
                  {columns.tax && <td className="px-2 py-1.5"><input aria-label={`Tax percent, line ${i + 1}`} type="number" step="any" className={cn(cellInput, "text-right")} value={numCell(it.tax)} onChange={(e) => update(it.id, { tax: toNum(e.target.value) })} /></td>}
                  <td className="px-3 py-1.5 text-right font-medium tabular-nums">{money(totals.lines[i]?.amount ?? 0)}</td>
                  <td className="px-1 py-1.5"><Button size="sm" variant="ghost" aria-label={`Remove line ${i + 1}`} icon={<Trash2 />} disabled={items.length === 1} onClick={() => setItems((l) => l.filter((x) => x.id !== it.id))} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-zinc-100 p-2 dark:border-zinc-800">
          <Button size="sm" variant="outline" icon={<Plus />} onClick={() => setItems((l) => [...l, { id: `i${randomId(10)}`, description: "", qty: 1, rate: null }])}>
            Add line
          </Button>
        </div>
      </Card>
      {items.some((it) => (it.qty ?? 0) < 0 || (it.rate ?? 0) < 0) && <Alert tone="warning">Some lines have a negative quantity or rate — check them before sending.</Alert>}
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Saved automatically in this browser and never uploaded. Check tax rates and legal requirements for your country before sending.
      </p>
    </div>
  );
}
