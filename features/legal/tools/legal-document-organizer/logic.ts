import { daysBetween } from "../../_shared/legal-p0-1/format";

export const CATEGORIES = [
  "Contract",
  "Agreement",
  "Policy",
  "Corporate",
  "HR",
  "Intellectual property",
  "Tax and compliance",
  "Insurance",
  "Real estate",
  "Finance",
  "Other",
] as const;

export const STATUSES = ["To collect", "Draft", "In review", "Signed", "Active", "Expired", "Archived"] as const;

/** Days before a renewal or expiry date at which a document is flagged. */
export const ATTENTION_DAYS = 60;

type RowLike = Record<string, unknown>;

const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

/** Starter rows: common legal documents a small business should have on file. */
export const STARTER_ROWS: Record<string, string>[] = [
  { name: "Certificate of incorporation or business registration", category: "Corporate", party: "Registrar or authority", tags: "registration, company", status: "To collect", notes: "Keep a certified copy as well as the original." },
  { name: "Founders' or shareholders' agreement", category: "Corporate", party: "Founders", tags: "equity, governance", status: "To collect" },
  { name: "Partnership deed or operating agreement", category: "Agreement", party: "Partners", tags: "partnership", status: "To collect" },
  { name: "Employment agreements and offer letters", category: "HR", party: "Employees", tags: "employees, hr", status: "To collect" },
  { name: "Contractor and freelancer agreements", category: "Contract", party: "Contractors", tags: "contractors", status: "To collect" },
  { name: "Signed NDAs", category: "Agreement", party: "Counterparties", tags: "confidentiality", status: "To collect" },
  { name: "Customer contract template", category: "Contract", party: "Customers", tags: "sales, template", status: "To collect" },
  { name: "Privacy policy and terms of service", category: "Policy", party: "Website users", tags: "website, privacy", status: "To collect" },
  { name: "Office lease or rental agreement", category: "Real estate", party: "Landlord", tags: "premises", status: "To collect", notes: "Note the notice period and rent review date." },
  { name: "Insurance policies", category: "Insurance", party: "Insurer", tags: "insurance, renewal", status: "To collect" },
  { name: "Trademark and domain registrations", category: "Intellectual property", party: "Registrar", tags: "brand, ip, renewal", status: "To collect" },
  { name: "Tax registrations and filings", category: "Tax and compliance", party: "Tax authority", tags: "tax, compliance", status: "To collect" },
  { name: "Loan and financing agreements", category: "Finance", party: "Lender", tags: "finance", status: "To collect" },
];

/** Tags from a comma or semicolon separated cell: lowercase, trimmed, without "#", unique, in order. */
export function splitTags(value: unknown): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text(value).split(/[,;]/)) {
    const tag = raw.trim().toLowerCase().replace(/^#/, "");
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      out.push(tag);
    }
  }
  return out;
}

export interface ExpiryInfo {
  days: number | null;
  label: string;
  level: "none" | "overdue" | "soon" | "ok";
}

/** How far a renewal or expiry date is from today (both yyyy-mm-dd). Empty or invalid dates give level "none". */
export function expiryInfo(expires: unknown, today: string): ExpiryInfo {
  const date = text(expires);
  if (!date || !today) return { days: null, label: "", level: "none" };
  const days = daysBetween(today, date);
  if (Number.isNaN(days)) return { days: null, label: "", level: "none" };
  const unit = (n: number) => (n === 1 ? "1 day" : `${n} days`);
  if (days < 0) return { days, label: `${unit(-days)} overdue`, level: "overdue" };
  if (days === 0) return { days, label: "Due today", level: "soon" };
  return { days, label: `${unit(days)} left`, level: days <= ATTENTION_DAYS ? "soon" : "ok" };
}

export interface Count {
  name: string;
  count: number;
}

export function categoryCounts(rows: readonly RowLike[]): Count[] {
  return [...CATEGORIES].map((name) => ({ name, count: rows.filter((r) => text(r.category) === name).length }));
}

export function statusCounts(rows: readonly RowLike[]): Count[] {
  return [...STATUSES].map((name) => ({ name, count: rows.filter((r) => text(r.status) === name).length }));
}

/** Tags used across all rows with how many documents carry each, most used first. */
export function tagCounts(rows: readonly RowLike[]): Count[] {
  const map = new Map<string, number>();
  for (const r of rows) for (const tag of splitTags(r.tags)) map.set(tag, (map.get(tag) ?? 0) + 1);
  return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export interface AttentionItem {
  name: string;
  expires: string;
  info: ExpiryInfo;
}

/** Documents whose renewal or expiry date has passed or is within 60 days, soonest first. Archived documents are ignored. */
export function needsAttention(rows: readonly RowLike[], today: string): AttentionItem[] {
  const items: AttentionItem[] = [];
  for (const r of rows) {
    if (text(r.status) === "Archived") continue;
    const info = expiryInfo(r.expires, today);
    if (info.level === "overdue" || info.level === "soon") items.push({ name: text(r.name) || "Untitled document", expires: text(r.expires), info });
  }
  return items.sort((a, b) => (a.info.days ?? 0) - (b.info.days ?? 0));
}

export interface OrganizerSummary {
  total: number;
  inForce: number;
  open: number;
  attention: number;
}

export function summarize(rows: readonly RowLike[], today: string): OrganizerSummary {
  const status = (r: RowLike) => text(r.status);
  return {
    total: rows.length,
    inForce: rows.filter((r) => status(r) === "Signed" || status(r) === "Active").length,
    open: rows.filter((r) => ["To collect", "Draft", "In review"].includes(status(r))).length,
    attention: needsAttention(rows, today).length,
  };
}
