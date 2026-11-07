import type { DocBlock } from "@/lib/doc-blocks";
import { toCsv } from "@/lib/csv";
import { slugify } from "@/lib/text";
import { daysBetween } from "../../_shared/legal-p0-1/format";
import { CUSTOM_GROUP, checkKey } from "./checklists";
import { buildTemplate } from "./templates";

export type ModuleKey = "contracts" | "policies" | "agreements";
export type DocStatus = "draft" | "review" | "approved" | "signed" | "archived";

export const MODULES: { key: ModuleKey; label: string; singular: string; description: string; partyLabel: string; blankTitle: string }[] = [
  { key: "contracts", label: "Contracts", singular: "contract", description: "Service, freelance, sales and employment contracts and letters.", partyLabel: "Counterparty", blankTitle: "New contract" },
  { key: "policies", label: "Policies", singular: "policy", description: "Workplace, website and customer-facing policies.", partyLabel: "Owner", blankTitle: "New policy" },
  { key: "agreements", label: "Agreements", singular: "agreement", description: "Collaboration, referral, reseller, supply and partnership agreements.", partyLabel: "Counterparty", blankTitle: "New agreement" },
];

export const STATUS_OPTIONS: { value: DocStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "approved", label: "Approved" },
  { value: "signed", label: "Signed or in force" },
  { value: "archived", label: "Archived" },
];

/** Days before a review or renewal date at which a document is flagged. */
export const ATTENTION_DAYS = 60;

export interface WorkspaceDoc {
  id: string;
  module: ModuleKey;
  title: string;
  status: DocStatus;
  /** Counterparty for contracts and agreements, owner for policies. */
  party: string;
  /** Comma-separated. */
  tags: string;
  effectiveDate: string;
  /** Review, renewal or expiry date. */
  reviewDate: string;
  notes: string;
  /** Light Markdown: # headings, - bullets, **Label:** value, blank line between paragraphs. */
  body: string;
  /** Template the document started from, or "". */
  templateId: string;
  updatedAt: string;
}

export interface Profile {
  companyName: string;
  companyAddress: string;
  contactEmail: string;
  jurisdiction: string;
  customLaw: string;
  venue: string;
  currency: string;
}

export interface WorkspaceState {
  version: 1;
  profile: Profile;
  docs: WorkspaceDoc[];
  /** Checklist ticks, keyed "<list>::<group>::<item>". */
  checks: Record<string, boolean>;
  /** Extra checklist items people added, keyed by list id. */
  customItems: Record<string, string[]>;
}

export const INITIAL_PROFILE: Profile = {
  companyName: "",
  companyAddress: "",
  contactEmail: "",
  jurisdiction: "india",
  customLaw: "",
  venue: "",
  currency: "INR",
};

export const INITIAL_STATE: WorkspaceState = { version: 1, profile: INITIAL_PROFILE, docs: [], checks: {}, customItems: {} };

/* ───────────── normalizing stored data ───────────── */

const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
const isModule = (v: unknown): v is ModuleKey => v === "contracts" || v === "policies" || v === "agreements";
const isStatus = (v: unknown): v is DocStatus => STATUS_OPTIONS.some((s) => s.value === v);

function normalizeDoc(raw: unknown): WorkspaceDoc | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = str(r.id);
  if (!id || !isModule(r.module)) return null;
  return {
    id,
    module: r.module,
    title: str(r.title, "Untitled document"),
    status: isStatus(r.status) ? r.status : "draft",
    party: str(r.party),
    tags: str(r.tags),
    effectiveDate: str(r.effectiveDate),
    reviewDate: str(r.reviewDate),
    notes: str(r.notes),
    body: str(r.body),
    templateId: str(r.templateId),
    updatedAt: str(r.updatedAt),
  };
}

function normalizeProfile(raw: unknown): Profile {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    companyName: str(r.companyName),
    companyAddress: str(r.companyAddress),
    contactEmail: str(r.contactEmail),
    jurisdiction: str(r.jurisdiction, INITIAL_PROFILE.jurisdiction) || INITIAL_PROFILE.jurisdiction,
    customLaw: str(r.customLaw),
    venue: str(r.venue),
    currency: str(r.currency, INITIAL_PROFILE.currency) || INITIAL_PROFILE.currency,
  };
}

/** Turns anything read from storage or a backup file into a valid workspace state. */
export function normalizeState(raw: unknown): WorkspaceState {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const seen = new Set<string>();
  const docs: WorkspaceDoc[] = [];
  if (Array.isArray(r.docs)) {
    for (const item of r.docs) {
      const d = normalizeDoc(item);
      if (d && !seen.has(d.id)) {
        seen.add(d.id);
        docs.push(d);
      }
    }
  }
  const checks: Record<string, boolean> = {};
  if (r.checks && typeof r.checks === "object") for (const [k, v] of Object.entries(r.checks as Record<string, unknown>)) if (v === true) checks[k] = true;
  const customItems: Record<string, string[]> = {};
  if (r.customItems && typeof r.customItems === "object") {
    for (const [k, v] of Object.entries(r.customItems as Record<string, unknown>)) {
      if (Array.isArray(v)) {
        const items = v.filter((x): x is string => typeof x === "string" && x.trim() !== "");
        if (items.length > 0) customItems[k] = [...new Set(items)];
      }
    }
  }
  return { version: 1, profile: normalizeProfile(r.profile), docs, checks, customItems };
}

/* ───────────── light Markdown <-> document blocks ───────────── */

const oneLine = (s: string) => s.replace(/\s*\n\s*/g, " ").trim();

/** The editable text of a document: # headings, - bullets, > small print, **Label:** value, --- rules. */
export function blocksToEditable(blocks: DocBlock[]): string {
  const chunks: string[] = [];
  let run: string[] = [];
  let runKind: "li" | "kv" | null = null;
  const flush = () => {
    if (run.length > 0) chunks.push(run.join("\n"));
    run = [];
    runKind = null;
  };
  for (const b of blocks) {
    if (b.type === "li" || b.type === "kv") {
      if (runKind !== b.type) flush();
      runKind = b.type;
      run.push(b.type === "li" ? `- ${oneLine(b.text)}` : `**${oneLine(b.label)}:** ${oneLine(b.value)}`);
      continue;
    }
    flush();
    switch (b.type) {
      case "h1":
        chunks.push(`# ${oneLine(b.text)}`);
        break;
      case "h2":
        chunks.push(`## ${oneLine(b.text)}`);
        break;
      case "h3":
        chunks.push(`### ${oneLine(b.text)}`);
        break;
      case "p":
        chunks.push(b.text.replace(/\n{2,}/g, "\n").trim());
        break;
      case "small":
        chunks.push(b.text.split("\n").map((l) => `> ${l}`).join("\n"));
        break;
      case "hr":
        chunks.push("---");
        break;
      case "spacer":
        chunks.push("");
        break;
    }
  }
  flush();
  return chunks.join("\n\n").replace(/^\n+/, "").replace(/\s+$/, "") + "\n";
}

/** The inverse of blocksToEditable. Two or more blank lines in a row become extra space. */
export function markdownToBlocks(md: string): DocBlock[] {
  const blocks: DocBlock[] = [];
  let para: string[] = [];
  let small: string[] = [];
  let blanks = 0;
  const flushPara = () => {
    if (para.length > 0) blocks.push({ type: "p", text: para.join("\n") });
    para = [];
  };
  const flushSmall = () => {
    if (small.length > 0) blocks.push({ type: "small", text: small.join("\n") });
    small = [];
  };
  for (const raw of md.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) {
      flushPara();
      flushSmall();
      blanks += 1;
      continue;
    }
    if (blanks >= 2 && blocks.length > 0) blocks.push({ type: "spacer", size: 12 });
    blanks = 0;
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    const quote = /^>\s?(.*)$/.exec(line);
    const kv = /^\*\*(.+?):\*\*\s*(.*)$/.exec(line);
    if (heading) {
      flushPara();
      flushSmall();
      blocks.push({ type: heading[1].length === 1 ? "h1" : heading[1].length === 2 ? "h2" : "h3", text: heading[2].trim() });
    } else if (/^-{3,}$/.test(line.trim())) {
      flushPara();
      flushSmall();
      blocks.push({ type: "hr" });
    } else if (kv) {
      flushPara();
      flushSmall();
      blocks.push({ type: "kv", label: kv[1], value: kv[2] });
    } else if (bullet) {
      flushPara();
      flushSmall();
      blocks.push({ type: "li", text: bullet[1].trim() });
    } else if (quote) {
      flushPara();
      small.push(quote[1]);
    } else {
      flushSmall();
      para.push(line);
    }
  }
  flushPara();
  flushSmall();
  return blocks;
}

/* ───────────── blanks such as [Client name] ───────────── */

const BLANK = /\[([A-Za-z][^[\]\n]{1,60})\]/g;

/** The labels of the bracketed blanks left in a text, each once, in order of appearance. */
export function extractBlanks(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of text.matchAll(BLANK)) {
    const label = m[1].trim();
    if (!seen.has(label)) {
      seen.add(label);
      out.push(label);
    }
  }
  return out;
}

/** Replaces every "[Label]" that has a non-empty value. Other blanks are left alone. */
export function applyBlanks(text: string, values: Record<string, string>): string {
  let out = text;
  for (const [label, value] of Object.entries(values)) {
    const v = value.trim();
    if (v) out = out.split(`[${label}]`).join(v);
  }
  return out;
}

/* ───────────── documents ───────────── */

export function newDocument(args: { id: string; module: ModuleKey; templateId: string | null; profile: Profile; today: string; now: string }): WorkspaceDoc {
  const mod = MODULES.find((m) => m.key === args.module) ?? MODULES[0];
  const built = args.templateId ? buildTemplate(args.templateId, { profile: args.profile, today: args.today }) : null;
  if (built) {
    return {
      id: args.id,
      module: args.module,
      title: args.profile.companyName.trim() ? `${built.title} - ${args.profile.companyName.trim()}` : built.title,
      status: "draft",
      party: "",
      tags: "",
      effectiveDate: "",
      reviewDate: "",
      notes: "",
      body: blocksToEditable(built.blocks),
      templateId: args.templateId ?? "",
      updatedAt: args.now,
    };
  }
  return { id: args.id, module: args.module, title: mod.blankTitle, status: "draft", party: "", tags: "", effectiveDate: "", reviewDate: "", notes: "", body: `# ${mod.blankTitle}\n\n`, templateId: "", updatedAt: args.now };
}

export function duplicateDocument(doc: WorkspaceDoc, id: string, now: string): WorkspaceDoc {
  return { ...doc, id, title: `${doc.title} (copy)`, status: "draft", updatedAt: now };
}

export interface FilterOptions {
  module: ModuleKey;
  query: string;
  status: DocStatus | "all";
}

/** The documents of one module that match the search text and status, most recently changed first. */
export function filterDocs(docs: readonly WorkspaceDoc[], o: FilterOptions): WorkspaceDoc[] {
  const q = o.query.trim().toLowerCase();
  return docs
    .filter((d) => d.module === o.module && (o.status === "all" || d.status === o.status) && (!q || [d.title, d.party, d.tags, d.notes].some((t) => t.toLowerCase().includes(q))))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title));
}

export interface DueState {
  level: "none" | "overdue" | "soon" | "ok";
  label: string;
  days: number | null;
}

/** How far a document's review or renewal date is from today (both yyyy-mm-dd). */
export function dueState(reviewDate: string, today: string): DueState {
  if (!reviewDate || !today) return { level: "none", label: "", days: null };
  const days = daysBetween(today, reviewDate);
  if (Number.isNaN(days)) return { level: "none", label: "", days: null };
  const unit = (n: number) => (n === 1 ? "1 day" : `${n} days`);
  if (days < 0) return { level: "overdue", label: `${unit(-days)} overdue`, days };
  if (days === 0) return { level: "soon", label: "Due today", days };
  return { level: days <= ATTENTION_DAYS ? "soon" : "ok", label: `${unit(days)} left`, days };
}

export function exportBlocks(doc: WorkspaceDoc): DocBlock[] {
  return markdownToBlocks(doc.body);
}

export function exportFilename(doc: WorkspaceDoc): string {
  return slugify(doc.title) || "document";
}

/* ───────────── summary ───────────── */

export interface WorkspaceStats {
  total: number;
  byModule: Record<ModuleKey, number>;
  byStatus: Record<DocStatus, number>;
  inProgress: number;
  inForce: number;
  attention: { doc: WorkspaceDoc; due: DueState }[];
  recent: WorkspaceDoc[];
}

export function workspaceStats(docs: readonly WorkspaceDoc[], today: string): WorkspaceStats {
  const byModule: Record<ModuleKey, number> = { contracts: 0, policies: 0, agreements: 0 };
  const byStatus: Record<DocStatus, number> = { draft: 0, review: 0, approved: 0, signed: 0, archived: 0 };
  for (const d of docs) {
    byModule[d.module] += 1;
    byStatus[d.status] += 1;
  }
  const attention = docs
    .filter((d) => d.status !== "archived")
    .map((doc) => ({ doc, due: dueState(doc.reviewDate, today) }))
    .filter((x) => x.due.level === "overdue" || x.due.level === "soon")
    .sort((a, b) => (a.due.days ?? 0) - (b.due.days ?? 0));
  const recent = [...docs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);
  return { total: docs.length, byModule, byStatus, inProgress: byStatus.draft + byStatus.review, inForce: byStatus.approved + byStatus.signed, attention, recent };
}

/* ───────────── export and backup ───────────── */

export function registerCsv(docs: readonly WorkspaceDoc[]): string {
  const moduleLabel = (m: ModuleKey) => MODULES.find((x) => x.key === m)?.label ?? m;
  const statusLabel = (s: DocStatus) => STATUS_OPTIONS.find((x) => x.value === s)?.label ?? s;
  return toCsv([
    ["Module", "Title", "Status", "Party or owner", "Tags", "Effective date", "Review or renewal date", "Last updated", "Notes"],
    ...docs.map((d) => [moduleLabel(d.module), d.title, statusLabel(d.status), d.party, d.tags, d.effectiveDate, d.reviewDate, d.updatedAt.slice(0, 10), d.notes]),
  ]);
}

export type ImportResult = { ok: true; state: WorkspaceState; docCount: number } | { ok: false; error: string };

/** Reads a backup file. Anything that does not look like a workspace backup gives a readable error. */
export function parseWorkspaceJson(text: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file is not valid JSON. Choose a backup file that was exported from this workspace." };
  }
  if (!data || typeof data !== "object" || Array.isArray(data) || !Array.isArray((data as Record<string, unknown>).docs)) {
    return { ok: false, error: "That file does not look like a workspace backup. It should contain a list of documents." };
  }
  const state = normalizeState(data);
  return { ok: true, state, docCount: state.docs.length };
}

/** Adds an imported workspace to the current one. Newer copies of the same document win. */
export function mergeStates(current: WorkspaceState, incoming: WorkspaceState): WorkspaceState {
  const byId = new Map(current.docs.map((d) => [d.id, d]));
  for (const d of incoming.docs) {
    const existing = byId.get(d.id);
    if (!existing || d.updatedAt > existing.updatedAt) byId.set(d.id, d);
  }
  const profile = { ...incoming.profile } as Profile;
  for (const key of Object.keys(current.profile) as (keyof Profile)[]) {
    const mine = current.profile[key];
    if (mine && mine !== INITIAL_PROFILE[key]) profile[key] = mine;
  }
  const customItems: Record<string, string[]> = { ...incoming.customItems };
  for (const [k, items] of Object.entries(current.customItems)) customItems[k] = [...new Set([...(customItems[k] ?? []), ...items])];
  return { version: 1, profile, docs: [...byId.values()], checks: { ...incoming.checks, ...current.checks }, customItems };
}

/* ───────────── checklist state ───────────── */

/** Ticks or unticks one checklist task. */
export function setCheck(s: WorkspaceState, key: string, done: boolean): WorkspaceState {
  const checks = Object.fromEntries(Object.entries(s.checks).filter(([k]) => k !== key));
  if (done) checks[key] = true;
  return { ...s, checks };
}

/** Adds your own task to a checklist (ignored when it is empty or already there). */
export function addCustomItem(s: WorkspaceState, listId: string, text: string): WorkspaceState {
  const item = text.trim();
  const current = s.customItems[listId] ?? [];
  if (!item || current.includes(item)) return s;
  return { ...s, customItems: { ...s.customItems, [listId]: [...current, item] } };
}

/** Removes one of your own tasks, and its tick. */
export function removeCustomItem(s: WorkspaceState, listId: string, text: string): WorkspaceState {
  const next = (s.customItems[listId] ?? []).filter((x) => x !== text);
  const customItems = Object.fromEntries(Object.entries(s.customItems).filter(([k]) => k !== listId));
  if (next.length > 0) customItems[listId] = next;
  const tick = checkKey(listId, CUSTOM_GROUP, text);
  return { ...s, customItems, checks: Object.fromEntries(Object.entries(s.checks).filter(([k]) => k !== tick)) };
}

/** Unticks every task in one checklist. */
export function resetList(s: WorkspaceState, listId: string): WorkspaceState {
  return { ...s, checks: Object.fromEntries(Object.entries(s.checks).filter(([k]) => !k.startsWith(`${listId}::`))) };
}
