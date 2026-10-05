export interface CurrencyInfo {
  code: string;
  label: string;
  locale: string;
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: "USD", label: "US Dollar ($)", locale: "en-US" },
  { code: "INR", label: "Indian Rupee (₹)", locale: "en-IN" },
  { code: "EUR", label: "Euro (€)", locale: "de-DE" },
  { code: "GBP", label: "British Pound (£)", locale: "en-GB" },
  { code: "JPY", label: "Japanese Yen (¥)", locale: "ja-JP" },
  { code: "CNY", label: "Chinese Yuan (¥)", locale: "zh-CN" },
  { code: "AUD", label: "Australian Dollar (A$)", locale: "en-AU" },
  { code: "CAD", label: "Canadian Dollar (C$)", locale: "en-CA" },
  { code: "SGD", label: "Singapore Dollar (S$)", locale: "en-SG" },
  { code: "AED", label: "UAE Dirham (AED)", locale: "en-AE" },
  { code: "SAR", label: "Saudi Riyal (SAR)", locale: "en-SA" },
  { code: "CHF", label: "Swiss Franc (CHF)", locale: "de-CH" },
  { code: "NZD", label: "New Zealand Dollar (NZ$)", locale: "en-NZ" },
  { code: "ZAR", label: "South African Rand (R)", locale: "en-ZA" },
  { code: "BRL", label: "Brazilian Real (R$)", locale: "pt-BR" },
  { code: "MXN", label: "Mexican Peso (MX$)", locale: "es-MX" },
  { code: "PKR", label: "Pakistani Rupee (Rs)", locale: "en-PK" },
  { code: "BDT", label: "Bangladeshi Taka (৳)", locale: "en-BD" },
  { code: "NPR", label: "Nepalese Rupee (Rs)", locale: "en-NP" },
  { code: "LKR", label: "Sri Lankan Rupee (Rs)", locale: "en-LK" },
  { code: "IDR", label: "Indonesian Rupiah (Rp)", locale: "id-ID" },
  { code: "MYR", label: "Malaysian Ringgit (RM)", locale: "ms-MY" },
  { code: "PHP", label: "Philippine Peso (₱)", locale: "en-PH" },
  { code: "NGN", label: "Nigerian Naira (₦)", locale: "en-NG" },
  { code: "KES", label: "Kenyan Shilling (KSh)", locale: "en-KE" },
];

const CURRENCY_LOCALE: Record<string, string> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c.locale]),
);

export function isFiniteNumber(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n);
}

export function round(n: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round((n + Number.EPSILON) * f) / f;
}

export interface NumberFormatOptions {
  /** Maximum fraction digits (default 2). */
  decimals?: number;
  /** Minimum fraction digits (default 0). */
  minDecimals?: number;
  /** 1.2K, 3.4M style. */
  compact?: boolean;
  locale?: string;
}

export function formatNumber(n: number, opts: NumberFormatOptions = {}): string {
  if (!isFiniteNumber(n)) return "—";
  const { decimals = 2, minDecimals = 0, compact = false, locale = "en-US" } = opts;
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: decimals,
    minimumFractionDigits: Math.min(minDecimals, decimals),
    notation: compact ? "compact" : "standard",
  }).format(n);
}

/** 1234567 -> "12,34,567" (Indian digit grouping). */
export function formatIndianNumber(n: number, decimals = 2): string {
  return formatNumber(n, { decimals, locale: "en-IN" });
}

export function formatCurrency(
  n: number,
  currency = "USD",
  opts: { decimals?: number; locale?: string; compact?: boolean } = {},
): string {
  if (!isFiniteNumber(n)) return "—";
  const locale = opts.locale ?? CURRENCY_LOCALE[currency] ?? "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: opts.decimals ?? 2,
      minimumFractionDigits: opts.decimals === 0 ? 0 : undefined,
      notation: opts.compact ? "compact" : "standard",
    }).format(n);
  } catch {
    return `${currency} ${formatNumber(n, { decimals: opts.decimals ?? 2 })}`;
  }
}

/** Formats a percentage value: 12.5 -> "12.5%". */
export function formatPercent(n: number, decimals = 2): string {
  if (!isFiniteNumber(n)) return "—";
  return `${formatNumber(n, { decimals })}%`;
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!isFiniteNumber(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${formatNumber(v, { decimals })} ${units[i]}`;
}

/** 3725 -> "1h 2m 5s". */
export function formatDuration(totalSeconds: number): string {
  if (!isFiniteNumber(totalSeconds)) return "—";
  const s = Math.max(0, Math.round(totalSeconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts: string[] = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (sec || parts.length === 0) parts.push(`${sec}s`);
  return parts.join(" ");
}

/** "hh:mm:ss" clock style. */
export function formatClock(totalSeconds: number, showHours = true): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (x: number) => String(x).padStart(2, "0");
  return showHours || h ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

/** Parse user-typed numbers like "1,234.5" or " 42 ". Returns NaN when invalid. */
export function parseNumber(input: string): number {
  const cleaned = input.replace(/[,\s_]/g, "");
  if (cleaned === "" || cleaned === "-" || cleaned === ".") return NaN;
  return Number(cleaned);
}
