/**
 * Renders every tool of a studio on the server (like `next build` does) and
 * validates each meta.ts. Catches browser-only code at module level and
 * missing SEO content early.
 *
 *   npx tsx scripts/ssr-smoke.tsx pdf [--only merge-pdf,split-pdf]
 */
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ToolMeta } from "../types/tool";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function checkMeta(m: ToolMeta, studio: string, slug: string): string[] {
  const p: string[] = [];
  if (!/^[A-Z][A-Z0-9]*-\d{3,4}$/.test(m.id ?? "")) p.push(`id "${m.id}" must look like PDF-001`);
  if (m.slug !== slug) p.push(`slug "${m.slug}" must equal folder "${slug}"`);
  if (m.studio !== studio) p.push(`studio "${m.studio}" must be "${studio}"`);
  if (!m.name?.trim()) p.push("name is empty");
  if (!m.description || m.description.length < 70 || m.description.length > 170) p.push(`description must be 70–170 chars (has ${m.description?.length ?? 0})`);
  if (!m.category?.trim()) p.push("category is empty");
  if (!["P0", "P1", "P2"].includes(m.priority)) p.push("priority must be P0, P1 or P2");
  if (!Array.isArray(m.keywords) || m.keywords.length < 4) p.push("keywords needs at least 4 phrases");
  if (!m.intro || m.intro.length < 120) p.push("intro must be at least 120 chars of real explanation");
  if (!Array.isArray(m.howTo) || m.howTo.length < 3) p.push("howTo needs at least 3 steps");
  if (!Array.isArray(m.faq) || m.faq.length < 3) p.push("faq needs at least 3 questions");
  else if (m.faq.some((f) => !f.q?.trim() || !f.a || f.a.length < 40)) p.push("every faq answer must be at least 40 chars");
  if (m.privacy !== "local" && m.privacy !== "network") p.push('privacy must be "local" or "network"');
  if (m.privacy === "network" && !m.networkNote) p.push("networkNote is required when privacy is network");
  return p;
}

async function main() {
  const studio = process.argv[2];
  if (!studio) {
    console.error("usage: tsx scripts/ssr-smoke.tsx <studio> [--only a,b]");
    process.exit(2);
  }
  const oi = process.argv.indexOf("--only");
  const only = oi > -1 ? new Set(process.argv[oi + 1].split(",")) : null;
  const dir = join(root, "features", studio, "tools");
  if (!existsSync(dir)) {
    console.log(`ssr-smoke: no tools in ${studio} yet.`);
    return;
  }
  const slugs = readdirSync(dir).filter((s) => (!only || only.has(s)) && existsSync(join(dir, s, "index.tsx")));
  let failed = 0;
  // Silence React warnings about useLayoutEffect etc. but keep real errors.
  const origError = console.error;
  for (const slug of slugs) {
    const problems: string[] = [];
    try {
      const metaMod = await import(pathToFileURL(join(dir, slug, "meta.ts")).href);
      problems.push(...checkMeta(metaMod.default as ToolMeta, studio, slug));
    } catch (e) {
      problems.push(`meta.ts failed to load: ${(e as Error).message}`);
    }
    try {
      const mod = await import(pathToFileURL(join(dir, slug, "index.tsx")).href);
      if (typeof mod.default !== "function") problems.push("index.tsx must default-export a React component");
      else {
        const logged: string[] = [];
        console.error = (...args: unknown[]) => logged.push(args.map(String).join(" "));
        const html = renderToString(createElement(mod.default));
        console.error = origError;
        if (!html || html.length < 20) problems.push("component rendered nothing on the server");
        const serious = logged.filter((l) => /Error|Cannot|undefined is not|is not a function/i.test(l) && !/useLayoutEffect/.test(l));
        if (serious.length) problems.push(`server render logged errors: ${serious[0].slice(0, 300)}`);
      }
    } catch (e) {
      console.error = origError;
      problems.push(`server render failed: ${(e as Error).message.split("\n")[0]} (move browser-only code into effects/handlers or a dynamic import)`);
    }
    if (problems.length) {
      failed++;
      console.log(`✗ ${slug}\n    - ${problems.join("\n    - ")}`);
    }
  }
  console.log(`ssr-smoke: ${slugs.length - failed}/${slugs.length} tools OK in ${studio}.`);
  if (failed) process.exit(1);
}

main();
