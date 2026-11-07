import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { decodePermissions, decryptPdf, describeCipher, encryptPdf, inspectEncryption, passwordStrength, verifyProtected, type ProtectOptions } from "./security";
import { makeSamplePdf, readWithPdfjs } from "./test-helpers";

const ALL_ALLOWED: ProtectOptions["permissions"] = {
  printing: "highResolution",
  modifying: true,
  copying: true,
  annotating: true,
  fillingForms: true,
  contentAccessibility: true,
  documentAssembly: true,
};

test("decodes permission bits", () => {
  const none = decodePermissions(-3904, 4);
  assert.deepEqual(Object.values(none).filter(Boolean), []);
  const all = decodePermissions(-4, 4);
  assert.ok(Object.values(all).every(Boolean));
  // -1340: print + high-quality print + accessibility only.
  const some = decodePermissions(-1340, 3);
  assert.deepEqual(some, { print: true, printHighQuality: true, modify: false, copy: false, annotate: false, fillForms: false, accessibility: true, assemble: false });
});

test("names ciphers", () => {
  assert.equal(describeCipher(5, 6, 256, "AESV3"), "AES-256");
  assert.equal(describeCipher(4, 4, 128, "AESV2"), "AES-128");
  assert.equal(describeCipher(2, 3, 128, null), "RC4 128-bit");
  assert.equal(describeCipher(1, 2, 40, null), "RC4 40-bit");
});

test("password strength grows with length and variety", () => {
  assert.equal(passwordStrength("").score, 0);
  assert.equal(passwordStrength("password123").score, 0);
  assert.ok(passwordStrength("aaaaaaaaaaaaaaaa").score <= 1);
  assert.ok(passwordStrength("Tr4il-Mango-Quiet-41").score >= 3);
});

test("protects a PDF so readers need the password and see the real metadata", async () => {
  const src = await makeSamplePdf({ title: "Payroll é", author: "Finance", language: "en-US" });
  const { bytes } = await encryptPdf(src, {
    userPassword: "open-sesame",
    ownerPassword: "owner-secret",
    algorithm: "AES-256",
    permissions: { ...ALL_ALLOWED, printing: "lowResolution", copying: false },
  });
  await assert.rejects(readWithPdfjs(bytes));
  const r = await readWithPdfjs(bytes, "open-sesame");
  assert.equal(r.info.Title, "Payroll é");
  assert.equal(r.info.Author, "Finance");
  assert.equal(r.info.Language, "en-US");
  assert.deepEqual(r.texts, ["Page 1", "Page 2", "Page 3"]);
  const info = await inspectEncryption(bytes);
  assert.equal(info.encrypted, true);
  assert.equal(info.cipher, "AES-256");
  assert.equal(info.openPasswordRequired, true);
  assert.equal(info.permissions?.copy, false);
  assert.equal(info.permissions?.print, true);
  assert.equal(info.permissions?.printHighQuality, false);
  assert.equal(await verifyProtected(bytes, "open-sesame", 3), true);
  assert.equal(await verifyProtected(bytes, "nope", 3), false);
});

test("AES-128 output opens in pdf.js too", async () => {
  const src = await makeSamplePdf({ title: "Old reader" });
  const { bytes } = await encryptPdf(src, { userPassword: "abc", ownerPassword: "def", algorithm: "AES-128", permissions: ALL_ALLOWED });
  const r = await readWithPdfjs(bytes, "abc");
  assert.equal(r.info.Title, "Old reader");
  assert.equal((await inspectEncryption(bytes)).cipher, "AES-128");
});

test("unlocks with the right password and keeps the document info", async () => {
  const src = await makeSamplePdf({ title: "Contract", language: "de-DE" });
  const { bytes } = await encryptPdf(src, { userPassword: "pw1", ownerPassword: "pw2", algorithm: "AES-256", permissions: ALL_ALLOWED });
  await assert.rejects(decryptPdf(bytes, "wrong"), /incorrect/);
  for (const pw of ["pw1", "pw2"]) {
    const plain = await decryptPdf(bytes, pw);
    const doc = await PDFDocument.load(plain);
    assert.equal(doc.isEncrypted, false);
    const r = await readWithPdfjs(plain);
    assert.equal(r.info.Title, "Contract");
    assert.equal(r.info.Language, "de-DE");
    assert.deepEqual(r.texts, ["Page 1", "Page 2", "Page 3"]);
  }
});

test("restriction-only files open without a password and can be cleared", async () => {
  const src = await makeSamplePdf({ title: "Read only" });
  const { bytes } = await encryptPdf(src, {
    userPassword: "",
    ownerPassword: "owner",
    algorithm: "AES-256",
    permissions: { ...ALL_ALLOWED, printing: false, copying: false, modifying: false },
  });
  const info = await inspectEncryption(bytes);
  assert.equal(info.openPasswordRequired, false);
  assert.equal(info.permissions?.print, false);
  const plain = await decryptPdf(bytes, "");
  assert.equal((await inspectEncryption(plain)).encrypted, false);
  assert.equal((await readWithPdfjs(plain)).info.Title, "Read only");
});

test("re-protects an already protected file with its current password", async () => {
  const src = await makeSamplePdf();
  const first = await encryptPdf(src, { userPassword: "one", ownerPassword: "x1", algorithm: "AES-256", permissions: ALL_ALLOWED });
  await assert.rejects(encryptPdf(first.bytes, { userPassword: "two", ownerPassword: "x2", algorithm: "AES-256", permissions: ALL_ALLOWED }, "bad"));
  const second = await encryptPdf(first.bytes, { userPassword: "two", ownerPassword: "x2", algorithm: "AES-256", permissions: ALL_ALLOWED }, "one");
  assert.equal(await verifyProtected(second.bytes, "two", 3), true);
  assert.equal(await verifyProtected(second.bytes, "one", 3), false);
});
