import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { writeFileSync } from "node:fs";
const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
for (let i = 1; i <= 3; i++) {
  const p = doc.addPage([595, 842]);
  p.drawText(`ToolNest QA fixture — page ${i}`, { x: 60, y: 760, size: 22, font, color: rgb(0.1, 0.1, 0.4) });
  p.drawText("Lorem text for extraction tests. Numbers: 1 2 3.", { x: 60, y: 720, size: 12, font });
  p.drawRectangle({ x: 60, y: 400, width: 200 + i * 40, height: 120, color: rgb(0.2, 0.5, 0.8) });
}
doc.setTitle("QA fixture");
doc.setAuthor("ToolNest");
writeFileSync(new URL("./sample.pdf", import.meta.url), await doc.save());
console.log("pdf ok");
