/**
 * Opens every tool page in headless Chrome and reports runtime problems:
 * page errors, console errors (incl. hydration mismatches) and tools that crashed.
 * Needs a running production server (npm run build && npx next start -p 3100).
 *
 *   npx tsx scripts/qa-browser.ts [--base http://localhost:3100] [--studio pdf] [--only a,b] [--concurrency 4]
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "playwright-core";
import { STUDIOS } from "../lib/studios";
import { findTools } from "./gen-registry";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n: string) => {
  const i = process.argv.indexOf(n);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const base = arg("--base") ?? "http://localhost:3100";
const studioArg = arg("--studio");
const only = arg("--only")?.split(",");
const concurrency = Number(arg("--concurrency") ?? 4);
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const interact = process.argv.includes("--interact");
const FIX = join(root, "scripts", "fixtures");

function fixturesFor(accept: string | null): string[] | null {
  const a = (accept ?? "").toLowerCase();
  if (a.includes("pdf")) return [join(FIX, "sample.pdf"), join(FIX, "sample.pdf")];
  if (a.includes("image") || /\.(png|jpe?g|webp)/.test(a)) return [join(FIX, "sample.png"), join(FIX, "sample.jpg")];
  if (a.includes("csv")) return [join(FIX, "sample.csv")];
  if (a.includes("json")) return [join(FIX, "sample.json")];
  if (a.includes("text") || a.includes(".txt") || a.includes(".md")) return [join(FIX, "sample.txt")];
  return null;
}

interface Result {
  url: string;
  ok: boolean;
  problems: string[];
  ms: number;
}

async function check(browser: Browser, url: string): Promise<Result> {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`page error: ${e.message.split("\n")[0]}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (/favicon|Download the React DevTools/i.test(t)) return;
    problems.push(`console: ${t.slice(0, 240)}`);
  });
  const t0 = Date.now();
  try {
    const res = await page.goto(url, { waitUntil: "networkidle", timeout: 45_000 });
    if (!res || res.status() >= 400) problems.push(`HTTP ${res?.status()}`);
    await page.waitForTimeout(400);
    const crashed = await page.locator("text=This tool hit an unexpected error").count();
    if (crashed) problems.push("tool crashed (error boundary shown)");
    const loading = await page.locator('[aria-label="Loading tool"]').count();
    if (loading) problems.push("tool still loading after network idle");
    if (interact) {
      const sample = page.getByRole("button", { name: "Sample", exact: true });
      if (await sample.count()) {
        await sample.first().click();
        await page.waitForTimeout(700);
      }
      const file = page.locator('input[type="file"]').first();
      if (await file.count()) {
        const files = fixturesFor(await file.getAttribute("accept"));
        const multiple = (await file.getAttribute("multiple")) !== null;
        if (files) {
          await file.setInputFiles(multiple ? files : files[0]);
          await page.waitForTimeout(1200);
          const primary = page.locator("button.bg-zinc-900:not([disabled])").first();
          if (await primary.count()) {
            const label = (await primary.innerText()).trim();
            if (!/download/i.test(label)) {
              await primary.click();
              await page.waitForTimeout(4000);
              const ready = await page.getByText(/is ready|are ready/).count();
              const alertCount = await page.locator('[role="alert"]').count();
              if (!ready && !alertCount) problems.push(`no result shown after clicking "${label}"`);
            }
          }
        }
      }
      const alerts = await page.locator('[role="alert"]').allInnerTexts();
      for (const a of alerts.map((x) => x.trim()).filter(Boolean)) problems.push(`alert after interaction: ${a.slice(0, 200)}`);
    }
  } catch (e) {
    problems.push(`navigation: ${(e as Error).message.split("\n")[0]}`);
  }
  await page.close();
  return { url, ok: problems.length === 0, problems, ms: Date.now() - t0 };
}

async function main() {
  const studios = STUDIOS.filter((s) => !studioArg || s.slug === studioArg);
  const urls = studios.flatMap((s) =>
    findTools(s.slug)
      .filter((t) => t.problems.length === 0 && (!only || only.includes(t.slug)))
      .map((t) => `${base}/${s.slug}/${t.slug}`),
  );
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const results: Result[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.max(1, concurrency) }, async () => {
      while (next < urls.length) {
        const url = urls[next++];
        const r = await check(browser, url);
        results.push(r);
        if (!r.ok) console.log(`✗ ${url}\n    - ${r.problems.join("\n    - ")}`);
      }
    }),
  );
  await browser.close();
  const failed = results.filter((r) => !r.ok);
  mkdirSync(join(root, ".check"), { recursive: true });
  writeFileSync(join(root, ".check", `qa-${studioArg ?? "all"}.json`), JSON.stringify(results, null, 2));
  console.log(`qa-browser: ${results.length - failed.length}/${results.length} pages OK`);
  process.exit(failed.length ? 1 : 0);
}

main();
