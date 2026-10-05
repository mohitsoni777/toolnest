"use client";

import { FileTool, num, str, type FieldDef, type FileResult, type ProcessContext, type Values } from "@/components/tool-kit";
import { Alert } from "@/components/ui";
import { replaceExt } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { canEncode, canvasHasAlpha, drawScaled, encodeCanvas } from "@/features/image/_shared/image-p0-1/canvas";
import { IMAGE_ACCEPT, decodeImage, describeImageFile } from "@/features/image/_shared/image-p0-1/decode";
import { inputFormatLabel } from "@/features/image/_shared/image-p0-1/formats";
import { useEncodeSupport } from "@/features/image/_shared/image-p0-1/hooks";
import { describeWebp, isWebpFile, sizeChangeText, webpInfo, type WebpInfo } from "./logic";

const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "direction",
    label: "Convert",
    default: "to",
    width: "full",
    options: [
      { value: "to", label: "Images → WebP" },
      { value: "from", label: "WebP → PNG or JPG" },
    ],
  },
  {
    type: "slider",
    key: "quality",
    label: "WebP quality",
    default: 80,
    min: 10,
    max: 100,
    suffix: "%",
    showIf: (v) => v.direction !== "from",
    hint: "75–85% suits photos; use 90–100% for screenshots and graphics with text.",
  },
  {
    type: "segmented",
    key: "out",
    label: "Save as",
    default: "png",
    showIf: (v) => v.direction === "from",
    options: [
      { value: "png", label: "PNG (lossless)" },
      { value: "jpeg", label: "JPG (smaller)" },
    ],
  },
  {
    type: "slider",
    key: "jpgQuality",
    label: "JPG quality",
    default: 92,
    min: 10,
    max: 100,
    suffix: "%",
    showIf: (v) => v.direction === "from" && v.out === "jpeg",
  },
  {
    type: "color",
    key: "background",
    label: "Fill for transparent areas",
    default: "#ffffff",
    showIf: (v) => v.direction === "from" && v.out === "jpeg",
    hint: "JPG can't store transparency.",
  },
];

async function readWebpInfo(file: File): Promise<WebpInfo | null> {
  if (!isWebpFile(file.type, file.name)) return null;
  return webpInfo(new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer()));
}

async function describe(file: File): Promise<string | null> {
  const info = await readWebpInfo(file).catch(() => null);
  return info ? describeWebp(info) : describeImageFile(file);
}

async function convertOne(file: File, o: Values, toWebp: boolean): Promise<FileResult> {
  const info = await readWebpInfo(file).catch(() => null);
  const d = await decodeImage(file);
  const canvas = drawScaled(d, d.width, d.height);
  const from = inputFormatLabel(file.type, file.name);
  const notes: string[] = [];
  if (info?.animated) notes.push("animated, first frame only");
  let blob: Blob;
  let name: string;
  let label: string;
  if (toWebp) {
    const q = Math.min(100, Math.max(10, num(o, "quality", 80)));
    blob = await encodeCanvas(canvas, "webp", q / 100);
    name = replaceExt(file.name, "webp");
    label = `${from} → WebP`;
    notes.push(`quality ${q}%`);
    if (info) notes.push("re-encoded");
  } else {
    const jpg = str(o, "out") === "jpeg";
    const bg = str(o, "background", "#ffffff");
    if (jpg) {
      const q = Math.min(100, Math.max(10, num(o, "jpgQuality", 92)));
      if (canvasHasAlpha(canvas)) notes.push(`transparency filled with ${bg.toUpperCase()}`);
      blob = await encodeCanvas(canvas, "jpeg", q / 100, bg);
      notes.push(`quality ${q}%`);
    } else {
      blob = await encodeCanvas(canvas, "png");
    }
    name = replaceExt(file.name, jpg ? "jpg" : "png");
    label = `${from} → ${jpg ? "JPG" : "PNG"}`;
    if (!info) notes.push(`input wasn't WebP`);
  }
  return { name, blob, note: [label, `${d.width} × ${d.height}`, `was ${formatBytes(file.size)}`, sizeChangeText(file.size, blob.size), ...notes].join(" · ") };
}

async function convertAll(files: File[], o: Values, ctx: ProcessContext): Promise<FileResult[]> {
  const toWebp = str(o, "direction", "to") !== "from";
  if (toWebp && !(await canEncode("webp"))) {
    throw new Error("This browser can display WebP but can't create WebP files (Safari has this limit). Use Chrome, Edge or Firefox to convert to WebP; WebP → PNG/JPG works here.");
  }
  const out: FileResult[] = [];
  for (let i = 0; i < files.length; i++) {
    if (ctx.signal.aborted) throw new Error("Cancelled.");
    const f = files[i];
    ctx.onProgress((i / files.length) * 100, `Converting ${f.name} (${i + 1} of ${files.length})`);
    await new Promise((r) => setTimeout(r, 0));
    try {
      out.push(await convertOne(f, o, toWebp));
    } catch (e) {
      throw new Error(`${f.name}: ${errorText(e)}`);
    }
  }
  ctx.onProgress(100, "Done");
  return out;
}

function WebpNote({ toWebp }: { toWebp: boolean }) {
  const { webp } = useEncodeSupport();
  if (toWebp && webp === false) {
    return (
      <Alert tone="warning" title="This browser can't create WebP files">
        Safari can show WebP images but can&apos;t encode them from a web page. Open this tool in Chrome, Edge or Firefox to convert to WebP, or switch to WebP → PNG or JPG.
      </Alert>
    );
  }
  return (
    <p className="text-xs text-zinc-500 dark:text-zinc-400">
      {toWebp
        ? "WebP keeps transparency and is usually 25–35% smaller than JPG at similar quality. Animated GIFs convert their first frame."
        : "PNG keeps every pixel and any transparency exactly; JPG is smaller but can't store transparency. Animated WebPs convert their first frame."}
    </p>
  );
}

export default function WebpConverter() {
  return (
    <FileTool
      accept={IMAGE_ACCEPT}
      multiple
      maxSizeMB={100}
      options={options}
      storageKey="webp-converter"
      process={convertAll}
      describeFile={describe}
      actionLabel="Convert"
      zipName="webp-converter.zip"
      dropLabel="Drop images or WebP files here, or click to choose"
      dropHint="JPG, PNG, GIF, HEIC and more to WebP — or WebP back to PNG/JPG. Batch conversion supported."
      renderOptionsExtra={(_files, o) => <WebpNote toWebp={str(o, "direction", "to") !== "from"} />}
    />
  );
}
