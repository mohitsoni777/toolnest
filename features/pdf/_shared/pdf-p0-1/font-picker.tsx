"use client";

import { useId } from "react";
import { Upload } from "lucide-react";
import { Field, Select } from "@/components/ui";
import { formatBytes } from "@/lib/format";
import { FONT_OPTIONS, isFontChoice, type FontChoice } from "./fonts";

export interface CustomFont {
  name: string;
  bytes: Uint8Array;
}

/** Built-in PDF fonts, or an uploaded .ttf/.otf for other scripts and brand fonts. */
export function FontPicker({
  value,
  onChange,
  font,
  onFont,
  label = "Font",
}: {
  value: FontChoice;
  onChange: (v: FontChoice) => void;
  font: CustomFont | null;
  onFont: (f: CustomFont | null) => void;
  label?: string;
}) {
  const id = useId();
  const fileId = useId();
  return (
    <div className="flex flex-col gap-2">
      <Field label={label} htmlFor={id}>
        <Select id={id} value={value} onChange={(v) => isFontChoice(v) && onChange(v)} options={FONT_OPTIONS} />
      </Field>
      {value === "custom" && (
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={fileId}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50 focus-within:ring-2 focus-within:ring-blue-500/50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
          >
            <Upload className="size-3.5" aria-hidden />
            {font ? "Choose another font" : "Choose a .ttf or .otf file"}
            <input
              id={fileId}
              type="file"
              accept=".ttf,.otf,font/ttf,font/otf,application/x-font-ttf"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                onFont({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
              }}
            />
          </label>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {font ? `${font.name} · ${formatBytes(font.bytes.length)}` : "Needed for non-Latin text such as Cyrillic, Greek, Hindi or CJK."}
          </span>
        </div>
      )}
    </div>
  );
}
