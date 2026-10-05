type Cell = string | number | boolean | null | undefined;

function escapeCell(v: Cell): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: Cell[][]): string {
  return rows.map((r) => r.map(escapeCell).join(",")).join("\r\n");
}

/** Parse CSV text into rows of strings (handles quotes, commas, newlines). */
export async function parseCsv(text: string, delimiter?: string): Promise<string[][]> {
  const Papa = (await import("papaparse")).default;
  const res = Papa.parse<string[]>(text.trim(), { delimiter, skipEmptyLines: true });
  return res.data;
}
