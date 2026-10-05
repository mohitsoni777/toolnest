/**
 * Compares the spec catalog with implemented tools.
 *   npx tsx scripts/progress.ts             # summary for every studio
 *   npx tsx scripts/progress.ts pdf         # list missing tools for one studio
 *   npx tsx scripts/progress.ts pdf --p0    # only missing P0 tools
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { findTools } from "./gen-registry";

interface SpecTool { id: string; name: string; priority: string; slug: string; category: string }
interface SpecStudio { slug: string; name: string; tools: SpecTool[] }

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const catalog: SpecStudio[] = JSON.parse(readFileSync(join(root, "data", "spec-catalog.json"), "utf8"));
const studio = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : null;
const p0Only = process.argv.includes("--p0");

let total = 0;
let done = 0;
let totalP0 = 0;
let doneP0 = 0;
for (const s of catalog) {
  if (studio && s.slug !== studio) continue;
  const built = new Set(findTools(s.slug).filter((t) => t.problems.length === 0).map((t) => t.id));
  const p0 = s.tools.filter((t) => t.priority === "P0" || t.priority === "");
  const b = s.tools.filter((t) => built.has(t.id)).length;
  const bp0 = p0.filter((t) => built.has(t.id)).length;
  total += s.tools.length;
  done += b;
  totalP0 += p0.length;
  doneP0 += bp0;
  if (studio) {
    const missing = s.tools.filter((t) => !built.has(t.id) && (!p0Only || t.priority === "P0" || t.priority === ""));
    console.log(`${s.name}: ${b}/${s.tools.length} built (P0 ${bp0}/${p0.length})`);
    for (const t of missing) console.log(`  ${t.id}  [${t.priority || "?"}]  ${t.name}  (${t.category})`);
  } else {
    console.log(`${s.slug.padEnd(18)} ${String(b).padStart(3)}/${String(s.tools.length).padEnd(3)}  P0 ${String(bp0).padStart(3)}/${p0.length}`);
  }
}
console.log(`\nTOTAL ${done}/${total} tools · P0 ${doneP0}/${totalP0}`);
