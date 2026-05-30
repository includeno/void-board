import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

import { normalizeSnapshot, validateSnapshot } from "../src/core.js";
import { drawioToNetviz, netvizToDrawio } from "../src/drawio.js";
import { inspectPen } from "../src/pen-inspect.js";
import { sampleSnapshot } from "../src/sample.js";

const normalized = normalizeSnapshot(sampleSnapshot);
assert.equal(validateSnapshot(normalized).ok, true);

const exported = netvizToDrawio(normalized, { modified: "2026-05-30T00:00:00.000Z" });
assert.match(exported.xml, /<mxfile/);
assert.match(exported.xml, /edge-client-gateway/);

const imported = drawioToNetviz(exported.xml, { fileName: "roundtrip.drawio" });
assert.equal(imported.snapshot.nodes.length, normalized.nodes.length);
assert.equal(imported.snapshot.edges.length, normalized.edges.length);
assert.equal(validateSnapshot(imported.snapshot).ok, true);

const pen = inspectPen(JSON.stringify({ pages: [], nodes: [], connectors: [] }), "sample.pen");
assert.equal(pen.detectedFormat, "json");
assert.equal(pen.supportDepth, "candidate-import");

const tmp = await mkdtemp(join(tmpdir(), "netviz-format-"));
const snapshotPath = join(tmp, "basic.netviz.json");
const drawioPath = join(tmp, "basic.drawio");
const importedPath = join(tmp, "imported.netviz.json");
const penPath = join(tmp, "sample.pen");
await writeFile(snapshotPath, `${JSON.stringify(sampleSnapshot, null, 2)}\n`);
await writeFile(penPath, JSON.stringify({ pages: [], nodes: [], connectors: [] }));

runCli(["validate", snapshotPath]);
runCli(["export", snapshotPath, "--format", "drawio", "-o", drawioPath]);
runCli(["import", drawioPath, "-o", importedPath]);
runCli(["inspect", penPath, "--json"]);

const importedSnapshot = JSON.parse(await readFile(importedPath, "utf8"));
assert.equal(importedSnapshot.nodes.length, sampleSnapshot.nodes.length);
assert.equal(importedSnapshot.edges.length, sampleSnapshot.edges.length);

console.log("All netviz-drawio-pen checks passed.");

function runCli(args) {
  const result = spawnSync(process.execPath, ["./bin/netviz-format.js", ...args], {
    cwd: new URL("..", import.meta.url),
    encoding: "utf8",
  });
  assert.equal(result.status, 0, `${args.join(" ")}\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`);
  return result.stdout;
}
