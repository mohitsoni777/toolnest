/** PDF date strings ("D:20230115103000+05'30'") made readable. */

export interface PdfDate {
  /** ISO 8601 with the original offset, e.g. 2023-01-15T10:30:00+05:30. */
  iso: string;
  /** "Jan 15, 2023, 10:30:00 (UTC+05:30)". */
  display: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Parse a PDF date string "D:YYYYMMDDHHmmSSOHH'mm'" (most parts optional). */
export function parsePdfDate(raw: string | null | undefined): PdfDate | null {
  if (!raw) return null;
  const m = /^(?:D:)?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?\s*(Z|[+-])?(\d{2})?'?(\d{2})?'?/.exec(raw.trim());
  if (!m) return null;
  const [, y, mo = "01", d = "01", h = "00", mi = "00", s = "00", sign, oh = "00", om = "00"] = m;
  const month = Number(mo);
  const day = Number(d);
  if (month < 1 || month > 12 || day < 1 || day > 31 || Number(h) > 23 || Number(mi) > 59 || Number(s) > 59) return null;
  const offset = !sign ? "" : sign === "Z" ? "Z" : `${sign}${oh}:${om}`;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}${offset}`;
  const zone = !sign ? "" : sign === "Z" || (oh === "00" && om === "00") ? " (UTC)" : ` (UTC${sign}${oh}:${om})`;
  return { iso, display: `${MONTHS[month - 1]} ${day}, ${y}, ${h}:${mi}:${s}${zone}` };
}
