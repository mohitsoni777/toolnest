import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDict, PDFDocument, PDFHexString, PDFName } from "pdf-lib";
import { readWithPdfjs } from "@/features/pdf/_shared/pdf-p0-1/test-helpers";
import { buildPlan, fieldNameProblem, isEditable, isNoop, rowsFromFields } from "./logic";
import { cleanMetadata, scanMetadata } from "./metadata-io";

const XMP = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:creator><rdf:Seq><rdf:li>Jane Doe</rdf:li></rdf:Seq></dc:creator></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;

async function sample(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([300, 300]);
  doc.addPage([300, 300]);
  doc.setTitle("Merger plan");
  doc.setAuthor("Jane Doe");
  doc.setSubject("Confidential");
  const info = doc.context.lookup(doc.context.trailerInfo.Info);
  assert.ok(info instanceof PDFDict);
  info.set(PDFName.of("Company"), PDFHexString.fromText("Acme"));
  const xmp = doc.context.stream(new TextEncoder().encode(XMP), { Type: "Metadata", Subtype: "XML" });
  doc.catalog.set(PDFName.of("Metadata"), doc.context.register(xmp));
  doc.getPage(0).node.set(PDFName.of("PieceInfo"), doc.context.obj({ Illustrator: { LastModified: "D:2024" } }));
  return doc.save();
}

test("rows, plans and validation", () => {
  const rows = rowsFromFields([
    { key: "Company", value: "Acme" },
    { key: "Author", value: "Jane" },
    { key: "Title", value: "Plan" },
  ]);
  assert.deepEqual(
    rows.map((r) => r.key),
    ["Title", "Author", "Company"],
  );
  rows[0].remove = false;
  rows[1].remove = false;
  rows[1].value = "Legal team";
  const plan = buildPlan([...rows, { key: "Project", original: "", value: "Atlas", remove: false, added: true }], { xmp: true, pieceInfo: false, thumbnails: false });
  assert.deepEqual(plan.removeKeys, ["Company"]);
  assert.deepEqual(plan.setValues, { Author: "Legal team", Project: "Atlas" });
  assert.equal(isEditable("CreationDate"), false);
  assert.match(fieldNameProblem("my field", []) ?? "", /letters, digits/);
  assert.match(fieldNameProblem("title", ["Title"]) ?? "", /already/);
  assert.equal(isNoop(buildPlan([], { xmp: true, pieceInfo: true, thumbnails: true }), { xmp: false, pieceInfo: false, thumbnails: false }), true);
});

test("finds info fields, XMP and application data", async () => {
  const scan = await scanMetadata(await sample());
  const keys = scan.fields.map((f) => f.key).sort();
  assert.deepEqual(keys, ["Author", "Company", "CreationDate", "Creator", "ModDate", "Producer", "Subject", "Title"]);
  assert.equal(scan.fields.find((f) => f.key === "Company")?.value, "Acme");
  assert.ok(scan.xmpBytes > 100);
  assert.equal(scan.pieceInfo, 1);
});

test("remove everything leaves no metadata behind", async () => {
  const bytes = await sample();
  const scan = await scanMetadata(bytes);
  const plan = buildPlan(rowsFromFields(scan.fields), { xmp: true, pieceInfo: true, thumbnails: true });
  const out = await cleanMetadata(bytes, plan);
  const after = await scanMetadata(out);
  assert.deepEqual(after.fields, []);
  assert.equal(after.xmpBytes, 0);
  assert.equal(after.pieceInfo, 0);
  const r = await readWithPdfjs(out);
  assert.equal(r.info.Title, undefined);
  assert.equal(r.info.Producer, undefined);
  assert.equal(r.numPages, 2);
  // The XMP text is gone from the file, not just unlinked.
  const raw = Buffer.from((await PDFDocument.load(out)).context.enumerateIndirectObjects().map(([, o]) => o.toString()).join("\n"));
  assert.ok(!raw.toString().includes("Jane Doe"));
});

test("keeping and editing selected fields", async () => {
  const bytes = await sample();
  const rows = rowsFromFields((await scanMetadata(bytes)).fields);
  for (const r of rows) {
    if (r.key === "Title") r.remove = false;
    if (r.key === "Author") {
      r.remove = false;
      r.value = "Legal team";
    }
  }
  const out = await cleanMetadata(bytes, buildPlan(rows, { xmp: true, pieceInfo: false, thumbnails: false }));
  const r = await readWithPdfjs(out);
  assert.equal(r.info.Title, "Merger plan");
  assert.equal(r.info.Author, "Legal team");
  assert.equal(r.info.Subject, undefined);
  assert.equal((await scanMetadata(out)).pieceInfo, 1);
});
