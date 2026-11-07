/** Standard document-information keys, in display order. */
export const STANDARD_KEYS = ["Title", "Author", "Subject", "Keywords", "Creator", "Producer", "CreationDate", "ModDate", "Trapped"] as const;

export const KEY_LABELS: Record<string, string> = {
  Title: "Title",
  Author: "Author",
  Subject: "Subject",
  Keywords: "Keywords",
  Creator: "Creator (application)",
  Producer: "Producer (PDF library)",
  CreationDate: "Created",
  ModDate: "Modified",
  Trapped: "Trapped",
};

/** Text fields people can retype; dates and Trapped can only be kept or removed. */
export function isEditable(key: string): boolean {
  return key !== "CreationDate" && key !== "ModDate" && key !== "Trapped";
}

/** Problem with a custom field name, or null. PDF names are kept to letters, digits, - and _. */
export function fieldNameProblem(name: string, existing: string[]): string | null {
  const n = name.trim();
  if (!n) return "Give the field a name.";
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(n)) return "Use letters, digits, - or _ (starting with a letter).";
  if (existing.some((k) => k.toLowerCase() === n.toLowerCase())) return `There is already a field called ${n}.`;
  return null;
}

export interface FieldRow {
  key: string;
  /** Value found in the file ("" for new fields). */
  original: string;
  /** Value to save when kept. */
  value: string;
  remove: boolean;
  added?: boolean;
}

export interface CleanPlan {
  removeKeys: string[];
  setValues: Record<string, string>;
  removeXmp: boolean;
  removePieceInfo: boolean;
  removeThumbnails: boolean;
}

/** Turn the table rows and switches into the edits to apply. */
export function buildPlan(rows: FieldRow[], extras: { xmp: boolean; pieceInfo: boolean; thumbnails: boolean }): CleanPlan {
  const removeKeys: string[] = [];
  const setValues: Record<string, string> = {};
  for (const r of rows) {
    if (r.remove || (r.added && !r.value.trim())) {
      if (!r.added) removeKeys.push(r.key);
    } else if (r.added || (isEditable(r.key) && r.value !== r.original)) {
      if (r.value.trim()) setValues[r.key] = r.value.trim();
      else removeKeys.push(r.key);
    }
  }
  return { removeKeys, setValues, removeXmp: extras.xmp, removePieceInfo: extras.pieceInfo, removeThumbnails: extras.thumbnails };
}

/** Rows for every field found, standard keys first. */
export function rowsFromFields(fields: { key: string; value: string }[]): FieldRow[] {
  const order = (k: string) => {
    const i = (STANDARD_KEYS as readonly string[]).indexOf(k);
    return i === -1 ? 100 : i;
  };
  return [...fields]
    .sort((a, b) => order(a.key) - order(b.key) || a.key.localeCompare(b.key))
    .map((f) => ({ key: f.key, original: f.value, value: f.value, remove: true }));
}

/** True when the plan changes nothing. */
export function isNoop(plan: CleanPlan, has: { xmp: boolean; pieceInfo: boolean; thumbnails: boolean }): boolean {
  return (
    plan.removeKeys.length === 0 &&
    Object.keys(plan.setValues).length === 0 &&
    !(plan.removeXmp && has.xmp) &&
    !(plan.removePieceInfo && has.pieceInfo) &&
    !(plan.removeThumbnails && has.thumbnails)
  );
}
