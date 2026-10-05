/**
 * One command a builder runs to verify a studio:
 *   npx tsx scripts/check-studio.ts <studio> [--only slug1,slug2] [--skip lint,tsc,test,ssr]
 *
 * 1. regenerates the studio registry
 * 2. type-checks only shared code + this studio (fast, ignores other studios)
 * 3. lints this studio
 * 4. runs this studio's *.test.ts files
 * 5. server-renders every tool and validates meta.ts
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const studio = process.argv[2];
if (!studio || studio.startsWith("--")) {
  console.error("usage: npx tsx scripts/check-studio.ts <studio> [--only a,b] [--skip lint,tsc,test,ssr]");
  process.exit(2);
}
const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const studioDir = join(root, "features", studio);
const only = arg("--only");
const onlySlugs = only ? only.split(",").map((x) => x.trim()).filter(Boolean) : [];
/** Folders this run is responsible for: just the listed tools, or the whole studio. */
const scopeDirs = onlySlugs.length
  ? [...onlySlugs.map((s) => join(studioDir, "tools", s)), ...(existsSync(join(studioDir, "_shared")) ? [join(studioDir, "_shared")] : [])]
  : [studioDir];
const skip = new Set((arg("--skip") ?? "").split(",").filter(Boolean));
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const results: { step: string; ok: boolean }[] = [];
function step(name: string, fn: () => boolean) {
  if (skip.has(name)) return;
  process.stdout.write(`\n── ${name} ──\n`);
  let ok = false;
  try {
    ok = fn();
  } catch (e) {
    console.log((e as Error).message);
    ok = false;
  }
  results.push({ step: name, ok });
}

function run(cmd: string, args: string[]): boolean {
  const r = spawnSync(cmd, args, { cwd: root, stdio: "inherit", env: process.env });
  return r.status === 0;
}

step("gen", () => {
  execFileSync(npx, ["tsx", "scripts/gen-registry.ts", "--studio", studio], { cwd: root, stdio: "inherit" });
  return true;
});

step("tsc", () => {
  mkdirSync(join(root, ".check"), { recursive: true });
  const cfg = join(root, ".check", `tsconfig.${studio}.json`);
  writeFileSync(
    cfg,
    JSON.stringify(
      {
        extends: "../tsconfig.json",
        compilerOptions: { incremental: false, noEmit: true },
        include: [
          "../next-env.d.ts",
          "../types/**/*",
          "../hooks/**/*",
          "../components/ui/**/*",
          "../components/charts/**/*",
          "../components/tool-kit/**/*",
          "../lib/*.ts",
          ...scopeDirs.map((d) => `../${relative(root, d)}/**/*`),
        ],
        exclude: [
          "../node_modules",
          "../features/catalog.generated.ts",
          // With --only, skip generated files: they import every tool in the studio,
          // including ones other builders are still writing.
          ...(onlySlugs.length ? [`../features/${studio}/*.generated.ts`, `../features/${studio}/*.generated.tsx`] : []),
        ],
      },
      null,
      2,
    ),
  );
  return run(npx, ["tsc", "-p", relative(root, cfg)]);
});

step("lint", () => run(npx, ["eslint", "--max-warnings", "0", ...scopeDirs.filter((d) => existsSync(d)).map((d) => relative(root, d))]));

step("test", () => {
  const tests = scopeDirs.flatMap((d) => walk(d)).filter((f) => f.endsWith(".test.ts"));
  if (tests.length === 0) {
    console.log("no tests found");
    return true;
  }
  return run(npx, ["tsx", "--test", ...tests.map((t) => relative(root, t))]);
});

step("ssr", () => run(npx, ["tsx", "scripts/ssr-smoke.tsx", studio, ...(only ? ["--only", only] : [])]));

console.log("\n══ check-studio summary ══");
for (const r of results) console.log(`${r.ok ? "✓" : "✗"} ${r.step}`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
