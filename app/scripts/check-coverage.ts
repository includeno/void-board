import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const coverageDir = join(root, "coverage");
const threshold = 95;

const result = spawnSync(process.execPath, [
  "test",
  "./tests/run-tests.ts",
  "--coverage",
  "--coverage-reporter=lcov",
  "--coverage-dir=coverage",
], {
  cwd: root,
  encoding: "utf8",
  stdio: "inherit",
});

if (result.status !== 0) {
  process.exitCode = result.status || 1;
  process.exit();
}

const lcov = await readFile(join(coverageDir, "lcov.info"), "utf8");
const totals = parseLcov(lcov);
const linePct = percent(totals.lines.hit, totals.lines.found);
const funcPct = percent(totals.functions.hit, totals.functions.found);

console.log(`Coverage: lines ${linePct.toFixed(2)}%, functions ${funcPct.toFixed(2)}%`);

if (linePct < threshold || funcPct < threshold) {
  console.error(`Coverage gate failed: lines and functions must both be >= ${threshold}%.`);
  process.exitCode = 1;
}

function parseLcov(text) {
  const totals = {
    lines: { found: 0, hit: 0 },
    functions: { found: 0, hit: 0 },
  };

  for (const record of text.split("end_of_record")) {
    const source = record.match(/^SF:(.+)$/m)?.[1];
    if (!source?.startsWith("src/")) continue;
    totals.lines.found += numberFrom(record, "LF");
    totals.lines.hit += numberFrom(record, "LH");
    totals.functions.found += numberFrom(record, "FNF");
    totals.functions.hit += numberFrom(record, "FNH");
  }

  return totals;
}

function numberFrom(record, key) {
  return Number(record.match(new RegExp(`^${key}:(\\d+)$`, "m"))?.[1] || 0);
}

function percent(hit, found) {
  return found === 0 ? 100 : (hit / found) * 100;
}
