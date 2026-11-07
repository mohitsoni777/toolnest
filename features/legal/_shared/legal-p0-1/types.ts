import type { DisputeMethod } from "./jurisdiction";

export interface PartyInput {
  name: string;
  address: string;
  email: string;
  signer: string;
  signerTitle: string;
}

export interface LawInput {
  /** A value from JURISDICTIONS. */
  jurisdiction: string;
  /** Free text, used when jurisdiction is "other". */
  customLaw: string;
  /** City (and state) whose courts or arbitration seat apply. */
  venue: string;
  disputes: DisputeMethod;
}

export const EMPTY_PARTY: PartyInput = { name: "", address: "", email: "", signer: "", signerTitle: "" };

/** Narrow a string from a form to one of the allowed values. */
export function oneOf<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}
