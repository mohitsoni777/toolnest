import { test } from "node:test";
import assert from "node:assert/strict";
import { decryptPdf, decodePermissions, encryptPdf, inspectEncryption, type EncryptionInfo } from "@/features/pdf/_shared/pdf-p0-1/security";
import { makeSamplePdf } from "@/features/pdf/_shared/pdf-p0-1/test-helpers";
import { isWeakCipher, restrictedActions, unlockCase, unlockProblem } from "./logic";

const info = (o: Partial<EncryptionInfo>): EncryptionInfo => ({
  encrypted: true,
  supported: true,
  cipher: "AES-256",
  revision: 6,
  keyBits: 256,
  permissions: null,
  openPasswordRequired: false,
  ...o,
});

test("picks the right unlock flow", () => {
  assert.equal(unlockCase(info({ encrypted: false })), "plain");
  assert.equal(unlockCase(info({ openPasswordRequired: true })), "password");
  assert.equal(unlockCase(info({})), "restrictions");
  assert.equal(unlockCase(info({ supported: false })), "unsupported");
});

test("lists restricted actions and weak ciphers", () => {
  assert.deepEqual(restrictedActions(decodePermissions(-1340, 3)), [
    "Copying text and images",
    "Editing the content",
    "Adding comments",
    "Filling in forms",
    "Inserting, rotating or deleting pages",
  ]);
  assert.equal(isWeakCipher("RC4 40-bit"), true);
  assert.equal(isWeakCipher("AES-256"), false);
});

test("explains what is missing before unlocking", () => {
  assert.match(unlockProblem("password", "", false) ?? "", /Enter the password/);
  assert.match(unlockProblem("restrictions", "", false) ?? "", /Confirm/);
  assert.equal(unlockProblem("restrictions", "", true), null);
  assert.equal(unlockProblem("password", "secret", false), null);
});

test("an unlocked file has no encryption left", async () => {
  const src = await makeSamplePdf({ title: "Statement" });
  const { bytes } = await encryptPdf(src, {
    userPassword: "",
    ownerPassword: "bank-owner",
    algorithm: "AES-128",
    permissions: { printing: false, modifying: false, copying: false, annotating: false, fillingForms: false, contentAccessibility: true, documentAssembly: false },
  });
  const before = await inspectEncryption(bytes);
  assert.equal(unlockCase(before), "restrictions");
  assert.ok(restrictedActions(before.permissions).includes("Printing"));
  const out = await decryptPdf(bytes, "");
  assert.equal(unlockCase(await inspectEncryption(out)), "plain");
});
