import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

import { normalizeSnapshot, validateSnapshot } from "../src/format/core";
import { drawioToNetviz, netvizToDrawio } from "../src/format/drawio";
import { inspectPen } from "../src/format/pen-inspect";
import { blocksForSnapshot, createCustomBlock, normalizeColor, resolveBlock } from "../src/blocks/registry";
import { sampleSnapshot } from "../src/data/sample";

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

const customBlock = createCustomBlock(sampleSnapshot, {
  label: "Redis Cache",
  subtitle: "In-memory cache",
  fill: "#fff0e6",
  accent: "#b85c18",
});
const snapshotWithCustom = normalizeSnapshot({
  ...sampleSnapshot,
  customBlocks: [customBlock],
});
assert.equal(resolveBlock(snapshotWithCustom, customBlock.id).label, "Redis Cache");
assert.ok(blocksForSnapshot(snapshotWithCustom).some((block) => block.id === customBlock.id && !block.builtin));
assert.equal(normalizeColor("hsl(210 80% 92%)", "#fff"), "hsl(210 80% 92%)");

const customSnapshot = normalizeSnapshot({
  version: "1",
  nodes: [{
    id: "partner-api",
    type: "partner-provider",
    position: { x: 120, y: 120 },
    width: 180,
    height: 72,
    data: {
      label: "Partner API",
      blockId: "partner-provider",
      fillColor: "hsl(210 80% 92%)",
      strokeColor: "rgb(10 20 30)",
    },
    style: { width: 180, height: 72 },
  }],
  edges: [],
  groups: [],
  customBlocks: [{
    id: "partner-provider",
    label: "Partner Provider",
    subtitle: "External API",
    fill: "hsl(210 80% 92%)",
    accent: "rgb(10 20 30)",
  }],
  settings: {},
});
assert.equal(customSnapshot.nodes[0].type, "partner-provider");
assert.equal(validateSnapshot(customSnapshot).ok, true);
assert.equal(resolveBlock(customSnapshot, "partner-provider").fill, "hsl(210 80% 92%)");

const customDrawio = netvizToDrawio(customSnapshot, { preserveNetvizMetadata: true });
const customImported = drawioToNetviz(customDrawio.xml, { fileName: "custom.drawio" });
assert.equal(customImported.snapshot.nodes[0].type, "partner-provider");
assert.equal(customImported.snapshot.nodes[0].data.blockId, "partner-provider");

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

const mcpList = runMcp([
  { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } },
  { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
]);
assert.equal(mcpList[0].result.serverInfo.version, "0.0.9");
assert.ok(mcpList[1].result.tools.some((tool) => tool.name === "convert_netviz_to_drawio"));

const mcpCall = runMcp([
  { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } },
  { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "validate_netviz_snapshot", arguments: { snapshot: sampleSnapshot } } },
]);
const mcpValidation = JSON.parse(mcpCall[1].result.content[0].text);
assert.equal(mcpValidation.ok, true);

console.log("All netviz-drawio-pen checks passed.");

function runCli(args) {
  const result = spawnSync(process.execPath, ["./bin/netviz-format.ts", ...args], {
    cwd: new URL("..", import.meta.url),
    encoding: "utf8",
  });
  assert.equal(result.status, 0, `${args.join(" ")}\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`);
  return result.stdout;
}

function runMcp(messages) {
  const input = messages.map((message) => {
    const body = JSON.stringify(message);
    return `Content-Length: ${Buffer.byteLength(body, "utf8")}\r\n\r\n${body}`;
  }).join("");
  const result = spawnSync(process.execPath, ["./mcp/server.ts"], {
    cwd: new URL("..", import.meta.url),
    input,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, `mcp\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`);
  return parseMcpFrames(result.stdout);
}

function parseMcpFrames(output) {
  const frames = [];
  let rest = output;
  while (rest.length > 0) {
    const headerEnd = rest.indexOf("\r\n\r\n");
    assert.notEqual(headerEnd, -1, `Missing MCP frame header in ${rest}`);
    const header = rest.slice(0, headerEnd);
    const match = header.match(/Content-Length:\s*(\d+)/i);
    assert.ok(match, `Missing content length in ${header}`);
    const length = Number(match[1]);
    const start = headerEnd + 4;
    const body = rest.slice(start, start + length);
    frames.push(JSON.parse(body));
    rest = rest.slice(start + length);
  }
  return frames;
}
