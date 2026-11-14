export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 2 : 1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function savedLabel(before: number, after: number): string {
  if (before === 0) return "0%";
  const pct = ((before - after) / before) * 100;
  return `${pct >= 0 ? "" : "+"}${Math.abs(pct).toFixed(1)}%${pct < 0 ? " larger" : ""}`;
}

export function countLinesOf(text: string): number {
  if (text === "") return 0;
  let n = 1;
  for (let i = text.indexOf("\n"); i >= 0; i = text.indexOf("\n", i + 1)) n++;
  return n;
}
