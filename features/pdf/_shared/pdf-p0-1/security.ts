/**
 * PDF password protection and removal with @cantoo/pdf-lib (loaded on demand).
 *
 * Two library quirks are handled here:
 *  - cantoo encrypts streams but not strings, so after `encrypt()` every string
 *    in the file is encrypted by `encryptAllStrings` and the file is written
 *    with a classic cross-reference table (no object streams);
 *  - when decrypting, cantoo can drop the trailer's /Info and /ID entries, so
 *    they are restored from a plain (non-decrypting) parse.
 */
import type { PDFName as CantooName, PDFObject as CantooObject } from "@cantoo/pdf-lib";
import { removeUnusedObjectsWith, type PdfObjectClasses } from "./pdf-doc";

export interface PermissionFlags {
  print: boolean;
  printHighQuality: boolean;
  modify: boolean;
  copy: boolean;
  annotate: boolean;
  fillForms: boolean;
  accessibility: boolean;
  assemble: boolean;
}

export const PERMISSION_LABELS: { key: keyof PermissionFlags; label: string }[] = [
  { key: "print", label: "Printing" },
  { key: "printHighQuality", label: "High-quality printing" },
  { key: "copy", label: "Copying text and images" },
  { key: "modify", label: "Editing the content" },
  { key: "annotate", label: "Adding comments" },
  { key: "fillForms", label: "Filling in forms" },
  { key: "accessibility", label: "Text access for screen readers" },
  { key: "assemble", label: "Inserting, rotating or deleting pages" },
];

const bit = (p: number, n: number) => ((p >>> 0) & (1 << (n - 1))) !== 0;

/** Decode the /P permission integer (bits per ISO 32000-1, table 22). */
export function decodePermissions(p: number, revision: number): PermissionFlags {
  const r3 = revision >= 3;
  const print = bit(p, 3);
  const annotate = bit(p, 6);
  return {
    print,
    printHighQuality: print && (r3 ? bit(p, 12) : true),
    modify: bit(p, 4),
    copy: bit(p, 5),
    annotate,
    fillForms: r3 ? bit(p, 9) || annotate : annotate,
    accessibility: r3 ? bit(p, 10) : bit(p, 5),
    assemble: r3 ? bit(p, 11) : bit(p, 4),
  };
}

/** "AES-256", "AES-128", "RC4 128-bit"… from the /Encrypt dictionary values. */
export function describeCipher(v: number, r: number, keyBits: number, cfm: string | null): string {
  if (v >= 5 || r >= 5 || cfm === "AESV3") return "AES-256";
  if (cfm === "AESV2") return "AES-128";
  if (cfm === "Identity") return "No encryption (identity filter)";
  if (v === 1 || keyBits === 40) return "RC4 40-bit";
  return `RC4 ${keyBits || 128}-bit`;
}

export interface StrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Very weak" | "Weak" | "Fair" | "Strong" | "Very strong";
  bits: number;
  hint: string;
}

const COMMON = ["password", "123456", "12345678", "qwerty", "letmein", "welcome", "admin", "iloveyou", "monkey", "abc123", "111111", "dragon", "secret", "passw0rd"];

/** Rough password strength from length, character variety and obvious patterns. */
export function passwordStrength(pw: string): StrengthResult {
  if (!pw) return { score: 0, label: "Very weak", bits: 0, hint: "Enter a password." };
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^\w\s]|_/.test(pw)) pool += 33;
  if (/\s/.test(pw)) pool += 1;
  if (/[^\x00-\x7F]/.test(pw)) pool += 100;
  const chars = [...pw];
  let bits = chars.length * Math.log2(Math.max(pool, 2));
  const unique = new Set(chars).size;
  if (unique <= 2) bits = Math.min(bits, 10);
  else if (unique < chars.length / 2) bits *= 0.7;
  const lower = pw.toLowerCase();
  if (COMMON.some((c) => lower.includes(c))) bits = Math.min(bits, 20);
  if (/^(?:0123456789|1234567890|abcdefghij|qwertyuiop)/.test(lower)) bits = Math.min(bits, 20);
  bits = Math.round(bits);
  const score = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
  const label = (["Very weak", "Weak", "Fair", "Strong", "Very strong"] as const)[score];
  const hint =
    score >= 3
      ? "Good. Store it somewhere safe; it can't be recovered if you forget it."
      : chars.length < 10
        ? "Use at least 10–12 characters, or a few random words."
        : "Add more words or mix letters, digits and symbols.";
  return { score, label, bits, hint };
}

export interface EncryptionInfo {
  encrypted: boolean;
  /** False for certificate (public-key) security and other non-password handlers. */
  supported: boolean;
  cipher: string | null;
  revision: number | null;
  keyBits: number | null;
  permissions: PermissionFlags | null;
  /** True when the file can't be opened without a password. */
  openPasswordRequired: boolean;
}

type Cantoo = typeof import("@cantoo/pdf-lib");
type CantooDoc = Awaited<ReturnType<Cantoo["PDFDocument"]["load"]>>;

let cantooPromise: Promise<Cantoo> | null = null;
function getCantoo(): Promise<Cantoo> {
  if (!cantooPromise) cantooPromise = import("@cantoo/pdf-lib");
  return cantooPromise;
}

async function loadRaw(lib: Cantoo, bytes: Uint8Array): Promise<CantooDoc> {
  try {
    return await lib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  } catch {
    throw new Error("This file could not be read as a PDF. It may be damaged or not a PDF.");
  }
}

/** Read the encryption dictionary and check whether an open password is needed. */
export async function inspectEncryption(bytes: Uint8Array): Promise<EncryptionInfo> {
  const lib = await getCantoo();
  const raw = await loadRaw(lib, bytes);
  const enc = raw.context.lookup(raw.context.trailerInfo.Encrypt);
  if (!raw.isEncrypted || !(enc instanceof lib.PDFDict)) {
    return { encrypted: false, supported: true, cipher: null, revision: null, keyBits: null, permissions: null, openPasswordRequired: false };
  }
  const filterName = enc.lookup(lib.PDFName.of("Filter"));
  if (!(filterName instanceof lib.PDFName) || filterName.decodeText() !== "Standard") {
    return { encrypted: true, supported: false, cipher: "Certificate or custom security", revision: null, keyBits: null, permissions: null, openPasswordRequired: true };
  }
  const num = (k: string) => {
    const v = enc.lookup(lib.PDFName.of(k));
    return v instanceof lib.PDFNumber ? v.asNumber() : null;
  };
  const v = num("V") ?? 0;
  const r = num("R") ?? 0;
  const p = num("P");
  const length = num("Length") ?? (v === 1 ? 40 : 128);
  let cfm: string | null = null;
  const cf = enc.lookup(lib.PDFName.of("CF"));
  const stmf = enc.lookup(lib.PDFName.of("StmF"));
  if (cf instanceof lib.PDFDict && stmf instanceof lib.PDFName) {
    const filter = cf.lookup(stmf);
    if (filter instanceof lib.PDFDict) {
      const m = filter.lookup(lib.PDFName.of("CFM"));
      if (m instanceof lib.PDFName) cfm = m.decodeText();
    }
  }
  let openPasswordRequired = false;
  try {
    await lib.PDFDocument.load(bytes, { password: "", updateMetadata: false });
  } catch {
    openPasswordRequired = true;
  }
  const keyBits = v >= 5 ? 256 : length;
  return {
    encrypted: true,
    supported: true,
    cipher: describeCipher(v, r, keyBits, cfm),
    revision: r,
    keyBits,
    permissions: p === null ? null : decodePermissions(p, r),
    openPasswordRequired,
  };
}

async function openDecrypted(lib: Cantoo, bytes: Uint8Array, password: string): Promise<CantooDoc> {
  const raw = await loadRaw(lib, bytes);
  if (!raw.isEncrypted) return lib.PDFDocument.load(bytes, { updateMetadata: false });
  let doc: CantooDoc;
  try {
    doc = await lib.PDFDocument.load(bytes, { password, updateMetadata: false });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (/password/i.test(msg)) {
      throw new Error(password ? "The password is incorrect. Check it and try again (passwords are case-sensitive)." : "This PDF needs its open password.");
    }
    throw new Error("This PDF uses an encryption method that can't be removed in the browser.");
  }
  if (doc.isEncrypted) throw new Error("This PDF could not be decrypted with that password.");
  // Restore trailer entries the decrypting parser can lose.
  const t = doc.context.trailerInfo;
  const rt = raw.context.trailerInfo;
  if (!t.Info && rt.Info && doc.context.lookup(rt.Info) instanceof lib.PDFDict) t.Info = rt.Info;
  if (!t.ID && rt.ID) t.ID = rt.ID;
  return doc;
}

/** Remove encryption with the user's password ("" for files that only restrict permissions). */
export async function decryptPdf(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const lib = await getCantoo();
  const doc = await openDecrypted(lib, bytes, password);
  removeUnusedObjectsWith(lib as unknown as PdfObjectClasses, doc.context);
  return doc.save({ useObjectStreams: true });
}

export interface ProtectOptions {
  userPassword: string;
  ownerPassword: string;
  algorithm: "AES-256" | "AES-128";
  permissions: {
    printing: false | "lowResolution" | "highResolution";
    modifying: boolean;
    copying: boolean;
    annotating: boolean;
    fillingForms: boolean;
    contentAccessibility: boolean;
    documentAssembly: boolean;
  };
}

/** Encrypt every string of every object (cantoo only encrypts streams). */
function encryptAllStrings(lib: Cantoo, doc: CantooDoc): void {
  const ctx = doc.context;
  const security = ctx.security;
  if (!security) throw new Error("Encryption was not set up.");
  const encRef = ctx.trailerInfo.Encrypt;
  const SIG = lib.PDFName.of("Sig");
  const walk = (o: CantooObject, fn: (b: Uint8Array) => Uint8Array, skipKey?: CantooName): CantooObject => {
    if (o instanceof lib.PDFString || o instanceof lib.PDFHexString) {
      const enc = fn(o.asBytes());
      let hex = "";
      for (const b of enc) hex += b.toString(16).padStart(2, "0");
      return lib.PDFHexString.of(hex);
    }
    if (o instanceof lib.PDFArray) {
      for (let i = 0; i < o.size(); i++) o.set(i, walk(o.get(i), fn));
      return o;
    }
    if (o instanceof lib.PDFDict) {
      for (const [k, v] of o.entries()) if (k !== skipKey) o.set(k, walk(v, fn));
      return o;
    }
    return o;
  };
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (ref === encRef) continue;
    const fn = security.getEncryptFn(ref.objectNumber, ref.generationNumber);
    if (obj instanceof lib.PDFStream) walk(obj.dict, fn);
    else if (obj instanceof lib.PDFDict) {
      const isSig = obj.lookup(lib.PDFName.of("Type")) === SIG;
      // A signature's /Contents is never encrypted (ISO 32000-1, 7.6.1).
      walk(obj, fn, isSig ? lib.PDFName.of("Contents") : undefined);
    } else walk(obj, fn);
  }
}

/**
 * Password-protect a PDF. `currentPassword` opens an already-encrypted input.
 * Returns the bytes and whether a PDF/A claim had to be removed (PDF/A forbids encryption).
 */
export async function encryptPdf(bytes: Uint8Array, opts: ProtectOptions, currentPassword = ""): Promise<{ bytes: Uint8Array; removedPdfA: boolean; pages: number }> {
  const lib = await getCantoo();
  const doc = await openDecrypted(lib, bytes, currentPassword);
  const pages = doc.getPageCount();
  removeUnusedObjectsWith(lib as unknown as PdfObjectClasses, doc.context);
  const options = {
    userPassword: opts.userPassword,
    ownerPassword: opts.ownerPassword,
    algorithm: opts.algorithm,
    permissions: opts.permissions,
  };
  let removedPdfA = false;
  try {
    doc.encrypt(options);
  } catch (e) {
    if (!(e instanceof Error) || !/PDF\/A/.test(e.message)) throw e;
    doc.catalog.delete(lib.PDFName.of("Metadata"));
    removedPdfA = true;
    doc.encrypt(options);
  }
  encryptAllStrings(lib, doc);
  return { bytes: await doc.save({ useObjectStreams: false }), removedPdfA, pages };
}

/** Check that a protected file opens with the given password and has the expected page count. */
export async function verifyProtected(bytes: Uint8Array, password: string, expectedPages: number): Promise<boolean> {
  const lib = await getCantoo();
  try {
    const doc = await lib.PDFDocument.load(bytes, { password, updateMetadata: false });
    return doc.getPageCount() === expectedPages;
  } catch {
    return false;
  }
}
