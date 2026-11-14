/** Client side of the Publisher converter: checks the file and calls the conversion server. */

export type Target = "pptx" | "pdf";

/** Every .pub file is an OLE2 compound document. */
const OLE_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
export const MAX_MB = 40;

export function looksLikePub(head: Uint8Array): boolean {
  return OLE_MAGIC.every((b, i) => head[i] === b);
}

export function outputName(input: string, target: Target): string {
  const stem = input.replace(/\.[^.]+$/, "") || "publication";
  return `${stem}.${target}`;
}

export function apiBase(env: string | undefined): string | null {
  const v = (env ?? "").trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(v) ? v : null;
}

export function errorMessage(status: number, body: string): string {
  let detail = "";
  try {
    const j = JSON.parse(body) as { detail?: unknown };
    if (typeof j.detail === "string") detail = j.detail;
  } catch {
    /* plain text body */
  }
  if (detail) return detail;
  if (status === 413) return `The file is larger than ${MAX_MB} MB.`;
  if (status === 503 || status === 502 || status === 504) return "The converter is busy or waking up. Please try again in a minute.";
  return `Conversion failed (error ${status}). Please try again.`;
}
