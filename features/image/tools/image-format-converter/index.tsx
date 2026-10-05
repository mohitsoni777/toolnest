"use client";

import { useMemo } from "react";
import { FileTool, bool, num, str, type FieldDef, type FileResult, type ProcessContext, type Values } from "@/components/tool-kit";
import { replaceExt } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { canvasHasAlpha, context2d, createCanvas, drawScaled, encodeCanvas, readPixels } from "@/features/image/_shared/image-p0-1/canvas";
import { IMAGE_ACCEPT, decodeImage, describeImageFile } from "@/features/image/_shared/image-p0-1/decode";
import { inputFormatLabel, sameFormat, savingsText } from "@/features/image/_shared/image-p0-1/formats";
import { useEncodeSupport } from "@/features/image/_shared/image-p0-1/hooks";
import { ICO_SETS, TARGET_EXT, TARGET_LABEL, buildIco, encodeBmp, isLossyTarget, parseHex, squareRect, targetKeepsAlpha, type Target } from "./logic";

const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

function buildOptions(webp: boolean | null, avif: boolean | null): FieldDef[] {
  return [
    {
      type: "select",
      key: "to",
      label: "Convert to",
      default: "jpeg",
      width: "full",
      options: [
        { value: "jpeg", label: "JPG — photos, works everywhere" },
        { value: "png", label: "PNG — lossless, keeps transparency" },
        ...(webp === false ? [] : [{ value: "webp", label: "WebP — small files, keeps transparency" }]),
        ...(avif ? [{ value: "avif", label: "AVIF — smallest files, newer apps" }] : []),
        { value: "bmp", label: "BMP — uncompressed bitmap" },
        { value: "ico", label: "ICO — favicon / Windows icon" },
      ],
    },
    {
      type: "slider",
      key: "quality",
      label: "Quality",
      default: 92,
      min: 10,
      max: 100,
      suffix: "%",
      showIf: (v) => isLossyTarget(String(v.to) as Target),
      hint: "Higher keeps more detail and makes bigger files.",
    },
    {
      type: "color",
      key: "background",
      label: "Fill for transparent areas",
      default: "#ffffff",
      showIf: (v) => v.to === "jpeg" || (v.to === "bmp" && !v.bmpAlpha),
      hint: "JPG and 24-bit BMP can't store transparency.",
    },
    {
      type: "toggle",
      key: "bmpAlpha",
      label: "Keep transparency (32-bit BMP)",
      default: false,
      showIf: (v) => v.to === "bmp",
      hint: "24-bit BMP opens in every program; 32-bit keeps alpha.",
    },
    {
      type: "select",
      key: "icoSizes",
      label: "Icon sizes",
      default: "favicon",
      showIf: (v) => v.to === "ico",
      options: [
        { value: "favicon", label: "Favicon: 16, 32 and 48 px" },
        { value: "windows", label: "App icon: 16 to 256 px (7 sizes)" },
        { value: "256", label: "Single 256 px icon" },
      ],
    },
    {
      type: "segmented",
      key: "icoFit",
      label: "Non-square images",
      default: "fit",
      showIf: (v) => v.to === "ico",
      options: [
        { value: "fit", label: "Fit with padding" },
        { value: "fill", label: "Crop to fill" },
      ],
    },
  ];
}

async function convertOne(file: File, o: Values): Promise<FileResult> {
  const d = await decodeImage(file);
  const to = (str(o, "to", "jpeg") || "jpeg") as Target;
  if (!(to in TARGET_EXT)) throw new Error("Choose an output format.");
  const bg = str(o, "background", "#ffffff");
  const bmpAlpha = bool(o, "bmpAlpha");
  const notes: string[] = [];
  let blob: Blob;
  let width = d.width;
  let height = d.height;

  if (to === "ico") {
    const sizes = ICO_SETS[str(o, "icoSizes", "favicon")] ?? ICO_SETS.favicon;
    const fit = str(o, "icoFit") === "fill" ? "fill" : "fit";
    const images: { size: number; png: Uint8Array }[] = [];
    for (const size of sizes) {
      const r = squareRect(d.width, d.height, size, fit);
      // Shrink in halving steps first so tiny icons stay crisp.
      const scaled = drawScaled(d, Math.max(1, Math.round(r.width)), Math.max(1, Math.round(r.height)));
      const c = createCanvas(size, size);
      const ctx = context2d(c);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(scaled, r.x, r.y, r.width, r.height);
      images.push({ size, png: new Uint8Array(await (await encodeCanvas(c, "png")).arrayBuffer()) });
    }
    blob = new Blob([buildIco(images)], { type: "image/x-icon" });
    width = height = Math.max(...sizes);
    notes.push(`${sizes.join(", ")} px icons`);
    if (d.width !== d.height) notes.push(fit === "fit" ? "padded to square" : "cropped to square");
  } else {
    const canvas = drawScaled(d, d.width, d.height);
    const mightHaveAlpha = sameFormat(file.type, file.name) !== "jpeg";
    if (!targetKeepsAlpha(to, bmpAlpha) && mightHaveAlpha && canvasHasAlpha(canvas)) notes.push(`transparency filled with ${bg.toUpperCase()}`);
    if (to === "bmp") {
      blob = new Blob([encodeBmp(readPixels(canvas).data, canvas.width, canvas.height, bmpAlpha, parseHex(bg))], { type: "image/bmp" });
      notes.push(bmpAlpha ? "32-bit" : "24-bit");
    } else {
      const q = Math.min(100, Math.max(10, num(o, "quality", 92)));
      blob = await encodeCanvas(canvas, to, q / 100, bg);
      if (isLossyTarget(to)) notes.push(`quality ${q}%`);
    }
  }
  const change = savingsText(file.size, blob.size);
  return {
    name: replaceExt(file.name, TARGET_EXT[to]),
    blob,
    note: [`${inputFormatLabel(file.type, file.name)} → ${TARGET_LABEL[to]}`, `${width} × ${height}`, `was ${formatBytes(file.size)}`, change, ...notes].join(" · "),
  };
}

async function convertAll(files: File[], o: Values, ctx: ProcessContext): Promise<FileResult[]> {
  const out: FileResult[] = [];
  for (let i = 0; i < files.length; i++) {
    if (ctx.signal.aborted) throw new Error("Cancelled.");
    const f = files[i];
    ctx.onProgress((i / files.length) * 100, `Converting ${f.name} (${i + 1} of ${files.length})`);
    await new Promise((r) => setTimeout(r, 0));
    try {
      out.push(await convertOne(f, o));
    } catch (e) {
      throw new Error(`${f.name}: ${errorText(e)}`);
    }
  }
  ctx.onProgress(100, "Done");
  return out;
}

function SupportNote({ webp, avif }: { webp: boolean | null; avif: boolean | null }) {
  const lines: string[] = [];
  if (avif === false) lines.push("AVIF output isn't offered because this browser can't encode AVIF images (opening AVIF files still works).");
  if (webp === false) lines.push("WebP output isn't offered because this browser can't encode WebP; try Chrome, Edge or Firefox.");
  lines.push("Animated GIF and WebP files convert their first frame. HEIC and TIFF files are decoded in your browser, which can take a few seconds.");
  return (
    <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-zinc-500 dark:text-zinc-400">
      {lines.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  );
}

export default function ImageFormatConverter() {
  const { webp, avif } = useEncodeSupport();
  const options = useMemo(() => buildOptions(webp, avif), [webp, avif]);
  return (
    <FileTool
      accept={IMAGE_ACCEPT}
      multiple
      maxSizeMB={100}
      options={options}
      storageKey="image-format-converter"
      process={convertAll}
      describeFile={describeImageFile}
      actionLabel="Convert images"
      zipName="converted-images.zip"
      dropLabel="Drop images here or click to choose"
      dropHint="PNG, JPG, WebP, AVIF, HEIC, GIF, BMP, ICO, TIFF or SVG. Convert as many as you like."
      renderOptionsExtra={() => <SupportNote webp={webp} avif={avif} />}
    />
  );
}
