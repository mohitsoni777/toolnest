import { PERMISSION_LABELS, type EncryptionInfo, type PermissionFlags } from "@/features/pdf/_shared/pdf-p0-1/security";

export type UnlockCase = "plain" | "password" | "restrictions" | "unsupported";

/** Which unlock flow applies to a file. */
export function unlockCase(info: EncryptionInfo): UnlockCase {
  if (!info.encrypted) return "plain";
  if (!info.supported) return "unsupported";
  return info.openPasswordRequired ? "password" : "restrictions";
}

/** Labels of the actions the file currently forbids. */
export function restrictedActions(p: PermissionFlags | null): string[] {
  if (!p) return [];
  return PERMISSION_LABELS.filter((l) => !p[l.key]).map((l) => l.label);
}

/** RC4 and 40-bit keys are considered broken. */
export function isWeakCipher(cipher: string | null): boolean {
  return Boolean(cipher && /RC4/.test(cipher));
}

/** Why the Unlock button is disabled, or null. */
export function unlockProblem(kind: UnlockCase, password: string, confirmed: boolean): string | null {
  if (kind === "plain") return "This PDF has no password or restrictions, so there is nothing to unlock.";
  if (kind === "unsupported") return "This PDF uses certificate-based security, which needs the recipient's digital ID and can't be removed here.";
  if (kind === "password" && !password) return "Enter the password that opens this PDF.";
  if (kind === "restrictions" && !confirmed) return "Confirm that you may remove the restrictions.";
  return null;
}
