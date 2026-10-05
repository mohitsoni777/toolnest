export interface ZipEntry {
  name: string;
  data: Blob | Uint8Array | string;
}

async function toBytes(data: ZipEntry["data"]): Promise<Uint8Array> {
  if (typeof data === "string") return new TextEncoder().encode(data);
  if (data instanceof Uint8Array) return data;
  return new Uint8Array(await data.arrayBuffer());
}

/** Build a .zip in the browser. Duplicate names get a numeric suffix. */
export async function zipFiles(entries: ZipEntry[]): Promise<Blob> {
  const { zipSync } = await import("fflate");
  const files: Record<string, Uint8Array> = {};
  for (const e of entries) {
    let name = e.name;
    let n = 1;
    while (files[name]) {
      const dot = e.name.lastIndexOf(".");
      name = dot > 0 ? `${e.name.slice(0, dot)} (${n})${e.name.slice(dot)}` : `${e.name} (${n})`;
      n++;
    }
    files[name] = await toBytes(e.data);
  }
  const out = zipSync(files, { level: 6 });
  const copy = new Uint8Array(out.byteLength);
  copy.set(out);
  return new Blob([copy.buffer], { type: "application/zip" });
}

export async function unzipFile(file: Blob): Promise<{ name: string; data: Uint8Array }[]> {
  const { unzipSync } = await import("fflate");
  const result = unzipSync(new Uint8Array(await file.arrayBuffer()));
  return Object.entries(result)
    .filter(([name]) => !name.endsWith("/"))
    .map(([name, data]) => ({ name, data }));
}
