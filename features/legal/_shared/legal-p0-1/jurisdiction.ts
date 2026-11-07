import { fill } from "./format";
import type { ClauseItem } from "./builder";

export type Region = "india" | "us" | "uk" | "canada" | "australia" | "singapore" | "uae" | "other";
export type DisputeMethod = "courts" | "mediation" | "arbitration";

export interface Jurisdiction {
  value: string;
  label: string;
  region: Region;
  /** Phrase used after "governed by": "the laws of India". */
  law: string;
}

export const JURISDICTIONS: Jurisdiction[] = [
  { value: "india", label: "India", region: "india", law: "the laws of India" },
  { value: "us-california", label: "United States - California", region: "us", law: "the laws of the State of California, United States" },
  { value: "us-newyork", label: "United States - New York", region: "us", law: "the laws of the State of New York, United States" },
  { value: "us-delaware", label: "United States - Delaware", region: "us", law: "the laws of the State of Delaware, United States" },
  { value: "us-texas", label: "United States - Texas", region: "us", law: "the laws of the State of Texas, United States" },
  { value: "us-florida", label: "United States - Florida", region: "us", law: "the laws of the State of Florida, United States" },
  { value: "uk-england", label: "United Kingdom - England and Wales", region: "uk", law: "the laws of England and Wales" },
  { value: "canada-ontario", label: "Canada - Ontario", region: "canada", law: "the laws of the Province of Ontario and the federal laws of Canada applicable there" },
  { value: "australia-nsw", label: "Australia - New South Wales", region: "australia", law: "the laws of New South Wales, Australia" },
  { value: "singapore", label: "Singapore", region: "singapore", law: "the laws of Singapore" },
  { value: "uae", label: "United Arab Emirates", region: "uae", law: "the laws of the United Arab Emirates" },
  { value: "other", label: "Other (type it below)", region: "other", law: "" },
];

export const JURISDICTION_OPTIONS = JURISDICTIONS.map((j) => ({ value: j.value, label: j.label }));

export interface ResolvedJurisdiction {
  region: Region;
  /** "the laws of India" */
  law: string;
  /** Short name, e.g. "India" or "United States - California". */
  label: string;
}

function guessRegion(text: string): Region {
  const t = text.toLowerCase();
  if (/\bindia\b/.test(t)) return "india";
  if (/\b(united states|usa|u\.s\.|america|state of)\b/.test(t)) return "us";
  if (/\b(united kingdom|england|wales|scotland|britain|u\.k\.|uk)\b/.test(t)) return "uk";
  if (/\bcanada\b/.test(t)) return "canada";
  if (/\baustralia\b/.test(t)) return "australia";
  if (/\bsingapore\b/.test(t)) return "singapore";
  if (/\b(emirates|uae|dubai|abu dhabi)\b/.test(t)) return "uae";
  return "other";
}

/** Turns the jurisdiction picker (and the free-text box used for "Other") into wording and a region. */
export function resolveJurisdiction(value: string, custom = ""): ResolvedJurisdiction {
  const found = JURISDICTIONS.find((j) => j.value === value);
  if (found && found.value !== "other") return { region: found.region, law: found.law, label: found.label };
  const text = custom.trim();
  if (!text) return { region: "other", law: "[governing law]", label: "[Governing law]" };
  const law = /^the laws? of\b/i.test(text) ? text : `the laws of ${text}`;
  return { region: guessRegion(text), law, label: text };
}

function arbitrationBody(region: Region): string {
  switch (region) {
    case "india":
      return "in accordance with the Arbitration and Conciliation Act, 1996 (as amended), before a sole arbitrator appointed by mutual agreement of the Parties";
    case "us":
      return "administered by the American Arbitration Association under its Commercial Arbitration Rules, before a single arbitrator";
    case "uk":
      return "under the Arbitration Act 1996, before a sole arbitrator appointed by agreement of the Parties";
    case "singapore":
      return "administered by the Singapore International Arbitration Centre in accordance with its Arbitration Rules in force at the time, before a sole arbitrator";
    default:
      return "before a sole arbitrator appointed by agreement of the Parties or, if they cannot agree within fifteen (15) days, by the competent court or arbitral institution at the seat of arbitration";
  }
}

/** Content for a "Governing Law and Disputes" clause. */
export function disputeItems(opts: { method: DisputeMethod; jur: ResolvedJurisdiction; venue: string }): ClauseItem[] {
  const { jur } = opts;
  const venue = fill(opts.venue, "City");
  const courts = jur.region === "us" ? `the state and federal courts located in ${venue}` : `the courts at ${venue}`;
  const items: ClauseItem[] = [`This Agreement, and any dispute arising out of or in connection with it, is governed by ${jur.law}, without regard to its conflict-of-laws rules.`];
  if (opts.method === "arbitration") {
    items.push(
      `Any dispute arising out of or in connection with this Agreement, including its existence, validity, interpretation, performance, breach or termination, shall be finally resolved by arbitration ${arbitrationBody(jur.region)}. The seat and venue of the arbitration shall be ${venue}, the language shall be English, and the award shall be final and binding on the Parties.`,
      `Nothing in this clause prevents either Party from asking a court of competent jurisdiction for urgent interim or injunctive relief to protect its confidential information or intellectual property.`,
    );
  } else if (opts.method === "mediation") {
    items.push(
      `Before starting court proceedings, the Parties shall try in good faith to resolve any dispute by negotiation between senior representatives. If the dispute is not resolved within fifteen (15) days after one Party gives written notice of it, the Parties shall refer it to mediation with a mediator they agree on, and share the mediator's fees equally.`,
      `If mediation does not resolve the dispute within thirty (30) days after it starts, either Party may bring proceedings in ${courts}, which shall have exclusive jurisdiction. Either Party may ask a court at any time for urgent interim or injunctive relief.`,
    );
  } else {
    items.push(`${courts.charAt(0).toUpperCase()}${courts.slice(1)} shall have exclusive jurisdiction over any dispute arising out of or in connection with this Agreement, and each Party submits to that jurisdiction.`);
  }
  return items;
}
