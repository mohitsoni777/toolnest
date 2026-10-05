"use client";

import { useEffect, useState } from "react";
import { MapPin, Search, ShieldCheck } from "lucide-react";
import { Alert, Badge, Button, Card, CopyButton, Dropzone, Input, KeyValueList, SectionTitle, SimpleTable, Spinner, Switch } from "@/components/ui";
import { DownloadButton } from "@/components/ui/actions";
import { baseName } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { canvasHasAlpha, drawScaled, encodeCanvas, makePreview } from "@/features/image/_shared/image-p0-1/canvas";
import { IMAGE_ACCEPT, decodeImage, type Decoded } from "@/features/image/_shared/image-p0-1/decode";
import { flattenTags, formatTagValue, mapLinks, summarize, toDms, type PhotoSummary, type Tags } from "@/features/image/_shared/image-p0-1/exif";
import { aspectLabel, inputFormatLabel, outputName, savingsText } from "@/features/image/_shared/image-p0-1/formats";
import { jpegComments, pngTextChunks, sniffFormat, stripJpeg, stripPng, stripWebp, webpMetadata, type PngText, type Removed, type Sniffed } from "./logic";

const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

const PARSE_OPTIONS = {
  tiff: true,
  ifd1: true,
  exif: true,
  gps: true,
  interop: true,
  xmp: true,
  icc: true,
  iptc: true,
  jfif: true,
  ihdr: true,
  makerNote: false,
  userComment: true,
  mergeOutput: false,
  sanitize: true,
  translateKeys: true,
  translateValues: true,
  reviveValues: true,
};

const GROUP_TITLES: Record<string, string> = {
  ifd0: "Image (IFD0)",
  exif: "Camera & exposure (EXIF)",
  gps: "Location (GPS)",
  ifd1: "Embedded thumbnail (IFD1)",
  interop: "Interoperability",
  iptc: "IPTC (captions, keywords, credits)",
  xmp: "XMP",
  icc: "Color profile (ICC)",
  jfif: "JFIF header",
  ihdr: "PNG header",
};
const ORDER = ["ifd0", "exif", "gps", "iptc", "xmp", "icc", "ifd1", "interop", "jfif", "ihdr"];
/** Groups whose presence means personal or descriptive metadata is left in a file. */
const SENSITIVE = ["ifd0", "exif", "gps", "iptc", "xmp", "ifd1"];

interface Group {
  id: string;
  title: string;
  rows: [string, string][];
}

interface Loaded {
  format: Sniffed;
  groups: Group[];
  raw: Record<string, unknown>;
  summary: PhotoSummary;
  orientation: number | null;
  texts: PngText[];
  comments: string[];
  xmpText: string | null;
  decoded: Decoded | null;
  previewUrl: string | null;
}

interface Clean {
  blob: Blob;
  name: string;
  removed: Removed[];
  kept: string[];
  method: "lossless" | "reencoded";
  /** Groups exifr still finds in the clean copy (should be empty). */
  leftovers: string[] | null;
}

type Exifr = typeof import("exifr").default;

async function loadExifr(): Promise<Exifr> {
  return (await import("exifr")).default;
}

function toGroups(raw: Record<string, unknown>): Group[] {
  const groups: Group[] = [];
  const keys = Object.keys(raw).sort((a, b) => {
    const ia = ORDER.indexOf(a);
    const ib = ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });
  const loose: Tags = {};
  for (const k of keys) {
    const v = raw[k];
    if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof Uint8Array)) {
      const flat = flattenTags(v as Tags);
      const rows = Object.entries(flat).map(([tag, val]) => [tag, formatTagValue(val)] as [string, string]);
      if (rows.length) groups.push({ id: k, title: GROUP_TITLES[k] ?? `XMP: ${k}`, rows });
    } else {
      loose[k] = v;
    }
  }
  const looseRows = Object.entries(loose).map(([tag, val]) => [tag, formatTagValue(val)] as [string, string]);
  if (looseRows.length) groups.push({ id: "other", title: "Other", rows: looseRows });
  return groups;
}

/** Merge all groups so the summary can find tags wherever they live (EXIF wins over XMP). */
function mergeForSummary(raw: Record<string, unknown>): Tags {
  const merged: Tags = {};
  const objects = Object.entries(raw).filter(([, v]) => v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof Uint8Array));
  for (const [k, v] of objects.sort(([a], [b]) => (["ifd0", "exif", "gps"].includes(a) ? 1 : 0) - (["ifd0", "exif", "gps"].includes(b) ? 1 : 0))) {
    if (k === "ifd1") continue;
    Object.assign(merged, flattenTags(v as Tags));
  }
  return merged;
}

function jsonOf(raw: Record<string, unknown>): string {
  return JSON.stringify(
    raw,
    (_k, v: unknown) => (v instanceof Uint8Array ? `(binary data, ${v.length} bytes)` : v instanceof Date ? formatTagValue(v) : v),
    2,
  );
}

/** Groups that exifr still finds in a cleaned file, ignoring headers and a lone Orientation tag. */
function leftoverGroups(raw: Record<string, unknown> | null): string[] {
  if (!raw) return [];
  return SENSITIVE.filter((g) => {
    const v = raw[g];
    if (!v || typeof v !== "object") return false;
    const keys = Object.keys(v as Tags);
    return g === "ifd0" ? keys.some((k) => k !== "Orientation") : keys.length > 0;
  }).map((g) => GROUP_TITLES[g] ?? g);
}

async function readAll(file: File): Promise<Loaded> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = sniffFormat(bytes);
  let raw: Record<string, unknown> = {};
  let orientation: number | null = null;
  let xmpText: string | null = null;
  try {
    const exifr = await loadExifr();
    let input: Uint8Array = bytes;
    if (format === "webp") {
      // exifr can't open WebP containers, but it reads the EXIF block inside them.
      const m = webpMetadata(bytes);
      xmpText = m.xmp;
      input = m.exif ?? new Uint8Array(0);
    }
    if (input.length) {
      const out: unknown = await exifr.parse(input, PARSE_OPTIONS);
      if (out && typeof out === "object") raw = out as Record<string, unknown>;
      const o: unknown = await exifr.orientation(input).catch(() => undefined);
      orientation = typeof o === "number" ? o : null;
    }
  } catch {
    // Formats without EXIF support (GIF, BMP, SVG) just show their basic details.
  }
  let decoded: Decoded | null = null;
  let previewUrl: string | null = null;
  try {
    decoded = await decodeImage(file);
    const thumb = makePreview(decoded, 640);
    previewUrl = URL.createObjectURL(decoded.via === "browser" ? file : await encodeCanvas(drawScaled(thumb, thumb.width, thumb.height), "png"));
  } catch {
    // Metadata can still be read from files the browser can't display.
  }
  return {
    format,
    groups: toGroups(raw),
    raw,
    summary: summarize(mergeForSummary(raw)),
    orientation,
    texts: format === "png" ? pngTextChunks(bytes) : [],
    comments: format === "jpeg" ? jpegComments(bytes) : [],
    xmpText,
    decoded,
    previewUrl,
  };
}

/** Clean copy: byte-level for JPEG, PNG and WebP; re-encoded for formats that can't be edited in place. */
async function makeClean(file: File, data: Loaded, keepIcc: boolean): Promise<Clean> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let result: { bytes: Uint8Array<ArrayBuffer>; removed: Removed[]; kept: string[] } | null = null;
  let mime = file.type || "application/octet-stream";
  if (data.format === "jpeg") {
    result = stripJpeg(bytes, { keepIcc, orientation: data.orientation });
    mime = "image/jpeg";
  } else if (data.format === "png") {
    result = stripPng(bytes);
    mime = "image/png";
  } else if (data.format === "webp") {
    result = stripWebp(bytes);
    mime = "image/webp";
  }
  let clean: Omit<Clean, "leftovers">;
  if (result) {
    const ext = data.format === "jpeg" ? (/\.jpe?g$/i.test(file.name) ? file.name.split(".").pop() ?? "jpg" : "jpg") : data.format;
    clean = { blob: new Blob([result.bytes], { type: mime }), name: outputName(file.name, "-no-metadata", ext), removed: result.removed, kept: result.kept, method: "lossless" };
  } else {
    if (!data.decoded) throw new Error("This file can't be opened by your browser, so a clean copy can't be made.");
    const canvas = drawScaled(data.decoded, data.decoded.width, data.decoded.height);
    const png = canvasHasAlpha(canvas) || data.format === "gif" || data.format === "tiff" || data.format === "bmp" || data.format === "unknown";
    const blob = await encodeCanvas(canvas, png ? "png" : "jpeg", 0.92);
    clean = {
      blob,
      name: outputName(file.name, "-no-metadata", png ? "png" : "jpg"),
      removed: [{ label: "All metadata (the picture was re-encoded)", bytes: Math.max(0, file.size - blob.size) }],
      kept: [png ? "Pixels (saved as lossless PNG)" : "Pixels (saved as JPG at 92% quality)"],
      method: "reencoded",
    };
  }
  // Read the clean copy back to confirm nothing personal is left.
  let leftovers: string[] | null = null;
  const cleanBytes = new Uint8Array(await clean.blob.arrayBuffer());
  if (sniffFormat(cleanBytes) === "webp") {
    const m = webpMetadata(cleanBytes);
    leftovers = [...(m.exif ? ["EXIF"] : []), ...(m.xmp ? ["XMP"] : [])];
  } else {
    try {
      const exifr = await loadExifr();
      const check: unknown = await exifr.parse(cleanBytes, PARSE_OPTIONS);
      leftovers = leftoverGroups(check && typeof check === "object" ? (check as Record<string, unknown>) : null);
    } catch {
      leftovers = null;
    }
  }
  return { ...clean, leftovers };
}

function Summary({ data, file }: { data: Loaded; file: File }) {
  const s = data.summary;
  const d = data.decoded;
  const items: { label: string; value: string }[] = [];
  const add = (label: string, value: string | null | undefined) => value && items.push({ label, value });
  add("Camera", s.camera);
  add("Lens", s.lens);
  add("Shutter speed", s.exposure);
  add("Aperture", s.aperture);
  add("ISO", s.iso?.replace(/^ISO /, ""));
  add("Focal length", s.focalLength);
  add("Date taken", s.taken);
  if (d) add("Resolution", `${d.width.toLocaleString("en-US")} × ${d.height.toLocaleString("en-US")} px (${Math.round((d.width * d.height) / 10_000) / 100} MP, ${aspectLabel(d.width, d.height)})`);
  add("Print resolution", s.dpi);
  add("Color profile", s.profile);
  add("Color space", s.colorSpace);
  add("Orientation", s.orientation);
  add("Flash", s.flash);
  add("Software", s.software);
  add("Author", s.author);
  add("Copyright", s.copyright);
  add("File", `${inputFormatLabel(file.type, file.name)} · ${formatBytes(file.size)}`);
  return <KeyValueList items={items} />;
}

function Workspace({ file, onReset }: { file: File; onReset: () => void }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [keepIcc, setKeepIcc] = useState(true);
  const [clean, setClean] = useState<Clean | null>(null);
  const [cleaning, setCleaning] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    readAll(file)
      .then((d) => {
        url = d.previewUrl;
        if (cancelled) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        setData(d);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(errorText(e));
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  const prepare = async (icc: boolean) => {
    if (!data) return;
    setCleaning(true);
    setError(null);
    try {
      setClean(await makeClean(file, data, icc));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setCleaning(false);
    }
  };

  if (!data) {
    return error ? (
      <Alert tone="error">{error}</Alert>
    ) : (
      <Card className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-500">
        <Spinner /> Reading metadata…
      </Card>
    );
  }

  const q = query.trim().toLowerCase();
  const groups = data.groups
    .map((g) => ({ ...g, rows: q ? g.rows.filter(([k, v]) => k.toLowerCase().includes(q) || v.toLowerCase().includes(q)) : g.rows }))
    .filter((g) => g.rows.length);
  const tagCount = data.groups.reduce((n, g) => n + g.rows.length, 0);
  const gps = data.summary.gps;
  const links = gps ? mapLinks(gps) : null;
  const canStripInPlace = data.format === "jpeg" || data.format === "png" || data.format === "webp";
  const isSvg = /svg/i.test(file.type) || /\.svg$/i.test(file.name);
  const hasAnything = tagCount > 0 || data.texts.length > 0 || data.comments.length > 0 || Boolean(data.xmpText);

  return (
    <div className="flex flex-col gap-4">
      {gps && links && (
        <Alert tone="warning" title="This photo contains its GPS location">
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <MapPin className="size-4 shrink-0" aria-hidden />
            {toDms(gps.lat, "lat")}, {toDms(gps.lon, "lon")} ({gps.lat.toFixed(6)}, {gps.lon.toFixed(6)})
            {gps.altitude !== null ? ` · altitude ${Math.round(gps.altitude)} m` : ""}
          </span>
          <span className="mt-1.5 flex flex-wrap items-center gap-2">
            <a className="font-medium underline underline-offset-2" href={links.osm} target="_blank" rel="noopener noreferrer">
              OpenStreetMap
            </a>
            <a className="font-medium underline underline-offset-2" href={links.google} target="_blank" rel="noopener noreferrer">
              Google Maps
            </a>
            <CopyButton text={`${gps.lat.toFixed(6)}, ${gps.lon.toFixed(6)}`} label="Copy coordinates" />
          </span>
          <span className="mt-1 block text-xs opacity-80">Opening a map link sends these coordinates to that website. Anyone you share the original file with can see this location.</span>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <SectionTitle aside={<Badge tone={hasAnything ? "amber" : "green"}>{hasAnything ? `${tagCount} tag${tagCount === 1 ? "" : "s"} found` : "No metadata"}</Badge>}>Summary</SectionTitle>
            <Summary data={data} file={file} />
            {!hasAnything && <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">No EXIF, GPS, XMP, IPTC or text metadata was found in this file.</p>}
          </Card>

          {(data.texts.length > 0 || data.comments.length > 0 || data.xmpText) && (
            <Card>
              <SectionTitle>Embedded text</SectionTitle>
              <div className="flex flex-col gap-3">
                {[
                  ...data.texts.map((t) => ({ title: `PNG text: ${t.keyword}`, text: t.text })),
                  ...data.comments.map((c, i) => ({ title: `JPEG comment ${data.comments.length > 1 ? i + 1 : ""}`.trim(), text: c })),
                  ...(data.xmpText ? [{ title: "XMP packet", text: data.xmpText }] : []),
                ].map((t, i) => (
                  <div key={`${t.title}-${i}`} className="rounded-xl border border-zinc-200 dark:border-zinc-800">
                    <div className="flex items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
                      <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">{t.title}</span>
                      <CopyButton text={t.text} variant="ghost" />
                    </div>
                    <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words p-3 font-mono text-xs text-zinc-800 dark:text-zinc-200">{t.text || "(empty)"}</pre>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {tagCount > 0 && (
            <Card>
              <SectionTitle
                aside={
                  <span className="flex flex-wrap gap-2">
                    <CopyButton text={() => jsonOf(data.raw)} label="Copy JSON" />
                    <DownloadButton filename={`${baseName(file.name)}-metadata.json`} text={() => jsonOf(data.raw)} mime="application/json" label="JSON" />
                  </span>
                }
              >
                All metadata
              </SectionTitle>
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" aria-hidden />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter tags, e.g. date, lens, GPS" aria-label="Filter tags" className="pl-9" />
              </div>
              <div className="flex flex-col gap-4">
                {groups.map((g) => (
                  <section key={g.id}>
                    <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      {g.title} <span className="font-normal normal-case">· {g.rows.length}</span>
                    </h4>
                    <SimpleTable headers={["Tag", "Value"]} rows={g.rows.map(([k, v]) => [<span key="k" className="font-medium">{k}</span>, <span key="v" className="break-all">{v}</span>])} maxHeight={360} />
                  </section>
                ))}
                {groups.length === 0 && <p className="text-sm text-zinc-500">No tags match “{query}”.</p>}
              </div>
            </Card>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            {data.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.previewUrl} alt={`Preview of ${file.name}`} className="mx-auto max-h-64 w-auto max-w-full rounded-lg bg-zinc-100 object-contain dark:bg-zinc-800" />
            ) : (
              <p className="py-6 text-center text-sm text-zinc-500">Preview not available for this file.</p>
            )}
            <p className="mt-3 break-all text-sm font-medium text-zinc-900 dark:text-zinc-100">{file.name}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {inputFormatLabel(file.type, file.name)} · {formatBytes(file.size)}
              {data.decoded ? ` · ${data.decoded.width} × ${data.decoded.height} px` : ""}
            </p>
            <Button variant="ghost" size="sm" className="mt-2" onClick={onReset}>
              Check another image
            </Button>
          </Card>

          <Card className="flex flex-col gap-3">
            <SectionTitle>Remove metadata</SectionTitle>
            {isSvg ? (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">SVG files are text, not camera images; edit them in a code or vector editor to remove comments and metadata.</p>
            ) : (
              <>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {canStripInPlace
                    ? "Removes EXIF, GPS, XMP, IPTC, comments and thumbnails without re-compressing the picture, so quality is unchanged."
                    : `${inputFormatLabel(file.type, file.name)} files are re-encoded to a new image without any metadata (JPG at 92% for photos, PNG for graphics).`}
                </p>
                {data.format === "jpeg" && (
                  <Switch
                    checked={keepIcc}
                    onChange={(v) => {
                      setKeepIcc(v);
                      setClean(null);
                    }}
                    label="Keep the color profile"
                    description="Recommended: removing it can change colors of wide-gamut photos. It holds no personal data."
                  />
                )}
                {!clean ? (
                  <Button onClick={() => prepare(keepIcc)} loading={cleaning} icon={<ShieldCheck />}>
                    Remove metadata
                  </Button>
                ) : (
                  <div className="flex flex-col gap-3">
                    <ul className="flex flex-col gap-1 text-sm">
                      {clean.removed.length === 0 && <li className="text-zinc-600 dark:text-zinc-400">There was nothing to remove.</li>}
                      {clean.removed.map((r, i) => (
                        <li key={`${r.label}-${i}`} className="flex justify-between gap-3">
                          <span className="text-zinc-700 dark:text-zinc-300">Removed: {r.label}</span>
                          {clean.method === "lossless" && <span className="shrink-0 tabular-nums text-zinc-500">{formatBytes(r.bytes)}</span>}
                        </li>
                      ))}
                      {clean.kept.map((k) => (
                        <li key={k} className="text-zinc-500 dark:text-zinc-400">
                          Kept: {k}
                        </li>
                      ))}
                    </ul>
                    {clean.leftovers && clean.leftovers.length === 0 && (
                      <p className="flex items-start gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                        <ShieldCheck className="mt-px size-3.5 shrink-0" aria-hidden /> Checked: the clean copy has no EXIF, GPS, XMP or IPTC data left.
                      </p>
                    )}
                    {clean.leftovers && clean.leftovers.length > 0 && <Alert tone="warning">Some metadata is still present: {clean.leftovers.join(", ")}.</Alert>}
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {formatBytes(file.size)} → {formatBytes(clean.blob.size)} ({savingsText(file.size, clean.blob.size)})
                    </p>
                    <DownloadButton size="md" variant="primary" filename={clean.name} getBlob={() => clean.blob} label="Download clean copy" />
                  </div>
                )}
              </>
            )}
          </Card>
        </div>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}

export default function ImageMetadataViewer() {
  const [file, setFile] = useState<File | null>(null);
  if (!file) {
    return (
      <Dropzone
        accept={IMAGE_ACCEPT}
        allowPaste
        maxSizeMB={200}
        onFiles={(fs) => setFile(fs[0] ?? null)}
        label="Drop a photo here or click to choose"
        hint="JPG, HEIC, PNG, WebP, AVIF, TIFF and more. The file is read on your device only."
      />
    );
  }
  return <Workspace key={`${file.name}-${file.size}-${file.lastModified}`} file={file} onReset={() => setFile(null)} />;
}
