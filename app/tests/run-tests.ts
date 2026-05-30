import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

import { exampleFilePath, listExamples, readExampleSnapshot } from "../examples/catalog";
import {
  assertValidSnapshot,
  createReport,
  finiteNumber,
  isObject,
  labelForNode,
  normalizeSnapshot,
  stringOrEmpty,
  validateSnapshot,
} from "../src/format/core";
import { drawioToTopoBoard, topoboardToDrawio } from "../src/format/drawio";
import { inspectPen } from "../src/format/pen-inspect";
import { blockExists, blocksForSnapshot, createCustomBlock, normalizeColor, resolveBlock } from "../src/blocks/registry";
import { sampleSnapshot } from "../src/data/sample";

const normalized = normalizeSnapshot(sampleSnapshot);
assert.equal(validateSnapshot(normalized).ok, true);

const exported = topoboardToDrawio(normalized, { modified: "2026-05-30T00:00:00.000Z" });
assert.match(exported.xml, /<mxfile/);
assert.match(exported.xml, /edge-client-gateway/);

const imported = drawioToTopoBoard(exported.xml, { fileName: "roundtrip.drawio" });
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

const customDrawio = topoboardToDrawio(customSnapshot, { preserveTopoBoardMetadata: true });
const customImported = drawioToTopoBoard(customDrawio.xml, { fileName: "custom.drawio" });
assert.equal(customImported.snapshot.nodes[0].type, "partner-provider");
assert.equal(customImported.snapshot.nodes[0].data.blockId, "partner-provider");

const warningReport = createReport("topoboard", "topoboard");
const normalizedFallbacks = normalizeSnapshot({
  nodes: [
    {},
    {
      id: "node-1",
      type: "",
      position: { x: "42", y: "not-a-number" },
      style: { width: "96", height: "bad" },
      data: { title: "Generated" },
    },
  ],
  edges: [{ value: "edge label", data: {}, style: "bad-style" }],
  groups: [{ id: "group-1" }, {}, null],
  customBlocks: "bad",
  settings: "bad",
}, { report: warningReport });
assert.equal(normalizedFallbacks.nodes[0].id, "node-1");
assert.equal(normalizedFallbacks.nodes[1].position.x, 42);
assert.equal(normalizedFallbacks.nodes[1].position.y, 220);
assert.equal(normalizedFallbacks.edges[0].data.label, "edge label");
assert.equal(normalizedFallbacks.groups.length, 1);
assert.ok(warningReport.warnings.some((item) => item.code === "NODE_ID_GENERATED"));
assert.ok(warningReport.warnings.some((item) => item.code === "DUPLICATE_NODE_ID"));
assert.equal(labelForNode({ data: { title: "Title" } }), "Title");
assert.equal(labelForNode({ label: "Legacy label" }), "Legacy label");
assert.equal(labelForNode({ data: { blockId: "cache" } }), "cache");
assert.equal(labelForNode({ type: "worker" }), "worker");
assert.equal(labelForNode({}), "Node");
assert.equal(finiteNumber("12.5", 0), 12.5);
assert.equal(finiteNumber("bad", 7), 7);
assert.equal(stringOrEmpty("  ok  "), "ok");
assert.equal(stringOrEmpty(12), "");
assert.equal(isObject({ a: 1 }), true);
assert.equal(isObject([1]), false);
assert.throws(() => assertValidSnapshot({ nodes: [{}], edges: [] }), /Every node must have an id/);

const invalidValidation = validateSnapshot({
  nodes: [
    "bad",
    { id: "dup", type: "", position: { x: Infinity, y: 1 }, width: -1, height: 0, style: {} },
    { id: "dup", type: "shape", position: { x: 0, y: 0 }, width: 1, height: 1, style: {} },
  ],
  edges: [
    "bad",
    { id: "", source: "missing", target: "dup" },
    { id: "edge-1", source: "dup", target: "missing" },
    { id: "edge-1", source: "dup", target: "dup" },
  ],
  groups: [{}, { id: "g" }, { id: "g" }],
});
for (const code of [
  "NODE_NOT_OBJECT",
  "NODE_ID_DUPLICATE",
  "NODE_TYPE_MISSING",
  "NODE_POSITION_INVALID",
  "NODE_SIZE_INVALID",
  "EDGE_NOT_OBJECT",
  "EDGE_ID_MISSING",
  "EDGE_ID_DUPLICATE",
  "EDGE_SOURCE_MISSING",
  "EDGE_TARGET_MISSING",
  "GROUP_ID_DUPLICATE",
]) {
  assert.ok(invalidValidation.errors.some((item) => item.code === code), code);
}
assert.ok(invalidValidation.warnings.some((item) => item.code === "GROUP_ID_MISSING"));
assert.equal(validateSnapshot(null).errors[0].code, "SNAPSHOT_NOT_OBJECT");
assert.ok(validateSnapshot({}).errors.some((item) => item.code === "NODES_NOT_ARRAY"));

assert.equal(blockExists(snapshotWithCustom, customBlock.id), true);
assert.equal(resolveBlock(snapshotWithCustom, "missing").id, "server");
assert.equal(createCustomBlock(snapshotWithCustom, { id: customBlock.id, label: "Redis Cache" }).id, `${customBlock.id}-2`);
assert.equal(blocksForSnapshot({ customBlocks: [{ id: "", label: "ignored" }, null] }).length, 7);
assert.equal(normalizeColor("<bad>", "#fff"), "#fff");
assert.equal(normalizeColor("var(--brand-color)", "#fff"), "var(--brand-color)");

assert.equal(inspectPen("").detectedFormat, "empty");
assert.equal(inspectPen(new Uint8Array([0x50, 0x4b, 0x03, 0x04])).detectedFormat, "zip-like");
assert.equal(inspectPen("SQLite format 3\0anything").detectedFormat, "sqlite");
assert.equal(inspectPen("{ broken").detectedFormat, "json-like");
assert.equal(inspectPen(JSON.stringify({ meta: true })).supportDepth, "inspect-only");
assert.equal(inspectPen(JSON.stringify([{ id: "root" }])).signals[0], "JSON root keys: array-root");
assert.equal(inspectPen("plain text page node connector").detectedFormat, "text");
assert.equal(inspectPen(new Uint8Array([0, 1, 2, 3, 255])).detectedFormat, "unknown-binary");
assert.equal(inspectPen(new TextEncoder().encode(JSON.stringify({ layers: [] })).buffer).supportDepth, "candidate-import");

assert.throws(() => drawioToTopoBoard("not drawio"), /uncompressed draw.io/);
assert.equal(drawioToTopoBoard("<mxfile></mxfile>").snapshot.nodes.length, 0);
const manualDrawio = [
  '<mxfile><diagram><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>',
  '<mxCell id="db" value="Redis db" style="rounded=1;fillColor=#fff;strokeColor=#111;" vertex="1" parent="1"><mxGeometry x="1" y="2" width="80" height="40" as="geometry"/></mxCell>',
  '<mxCell id="image" value="Image" style="shape=image;image=https%3A%2F%2Fexample.com%2Fa.png;" vertex="1" parent="1"><mxGeometry x="2" y="3" width="80" height="40" as="geometry"/></mxCell>',
  '<mxCell id="ellipse" value="Circle" style="shape=ellipse;fillColor=none;" vertex="1" parent="1"><mxGeometry x="3" y="4" width="80" height="40" as="geometry"/></mxCell>',
  '<mxCell id="diamond" value="Diamond" style="shape=rhombus;" vertex="1" parent="1"><mxGeometry x="4" y="5" width="80" height="40" as="geometry"/></mxCell>',
  '<mxCell id="text" value="Text" style="text=1;strokeColor=none;" vertex="1" parent="1"><mxGeometry x="5" y="6" width="80" height="40" as="geometry"/></mxCell>',
  '<mxCell id="unknown" value="Mystery" style="sketch=1;" vertex="1" parent="1"><mxGeometry x="6" y="7" width="80" height="40" as="geometry"/></mxCell>',
  '<mxCell id="edge-valid" value="flow" style="endArrow=block;dashed=1;strokeColor=#222;" edge="1" parent="1" source="db" target="ellipse"><mxGeometry relative="1" as="geometry"/></mxCell>',
  '<mxCell id="edge-missing" edge="1" parent="1" source="db" target="missing"><mxGeometry relative="1" as="geometry"/></mxCell>',
  "</root></mxGraphModel></diagram></mxfile>",
].join("");
const manualImported = drawioToTopoBoard(manualDrawio);
assert.equal(manualImported.snapshot.nodes.find((node) => node.id === "db").data.blockId, "database");
assert.equal(manualImported.snapshot.nodes.find((node) => node.id === "image").type, "image");
assert.equal(manualImported.snapshot.nodes.find((node) => node.id === "ellipse").data.shape, "circle");
assert.equal(manualImported.snapshot.nodes.find((node) => node.id === "diamond").data.shape, "diamond");
assert.equal(manualImported.snapshot.nodes.find((node) => node.id === "text").type, "text");
assert.equal(manualImported.snapshot.edges[0].style.strokeDasharray, "6 4");
assert.ok(manualImported.report.unsupported.some((item) => item.objectId === "edge-missing"));

const styleSnapshot = normalizeSnapshot({
  version: "1",
  nodes: [
    { id: "txt", type: "text", position: { x: 0, y: 0 }, width: 80, height: 40, data: { label: "Text", fontColor: "#333" }, style: {} },
    { id: "img", type: "image", position: { x: 0, y: 0 }, width: 80, height: 40, data: { label: "Image", src: "https://example.com/a.png" }, style: {} },
    { id: "circle", type: "shape", position: { x: 0, y: 0 }, width: 80, height: 40, data: { label: "Circle", shape: "circle" }, style: {} },
    { id: "diamond", type: "shape", position: { x: 0, y: 0 }, width: 80, height: 40, data: { label: "Diamond", shape: "diamond" }, style: {} },
  ],
  edges: [{ id: "dashed", source: "txt", target: "img", data: { lineStyle: "dashed", strokeColor: "var(--edge)" }, style: {} }],
  groups: [],
  customBlocks: [],
  settings: {},
});
const styleDrawio = topoboardToDrawio(styleSnapshot, { preserveTopoBoardMetadata: false });
assert.match(styleDrawio.xml, /shape=image/);
assert.match(styleDrawio.xml, /ellipse/);
assert.match(styleDrawio.xml, /rhombus/);
assert.doesNotMatch(styleDrawio.xml, /topoboardType=/);

const tmp = await mkdtemp(join(tmpdir(), "topoboard-"));
const snapshotPath = join(tmp, "basic.topoboard.json");
const drawioPath = join(tmp, "basic.drawio");
const importedPath = join(tmp, "imported.topoboard.json");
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

const examples = listExamples();
assert.ok(examples.length >= 21);
assert.deepEqual(new Set(examples.map((example) => example.complexity)), new Set(["simple", "medium", "complex", "enterprise"]));

const examplesList = JSON.parse(runCli(["examples", "--json"]));
assert.equal(examplesList.count, examples.length);
assert.ok(examplesList.examples.some((example) => example.id === "large-saas-platform"));

const simpleExamples = JSON.parse(runCli(["examples", "--complexity", "simple", "--json"]));
assert.ok(simpleExamples.count >= 4);
assert.ok(simpleExamples.examples.every((example) => example.complexity === "simple"));

const generatedExamplePath = join(tmp, "large-saas-platform.topoboard.json");
runCli(["example", "large-saas-platform", "-o", generatedExamplePath]);
runCli(["validate", generatedExamplePath]);

for (const example of examples) {
  const snapshot = await readExampleSnapshot(example.id);
  assert.equal(snapshot.nodes.length, example.nodes, example.id);
  assert.equal(snapshot.edges.length, example.edges, example.id);
  assert.equal(validateSnapshot(normalizeSnapshot(snapshot)).ok, true, example.id);
  const sourcePath = exampleFilePath(example);
  const exportedPath = join(tmp, "examples", `${example.id}.drawio`);
  runCli(["validate", sourcePath]);
  runCli(["export", sourcePath, "--format", "drawio", "-o", exportedPath]);
}

const mcpList = runMcp([
  { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } },
  { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
]);
assert.equal(mcpList[0].result.serverInfo.version, "0.0.22");
assert.ok(mcpList[1].result.tools.some((tool) => tool.name === "list_topoboard_examples"));
assert.ok(mcpList[1].result.tools.some((tool) => tool.name === "get_topoboard_example"));
assert.ok(mcpList[1].result.tools.some((tool) => tool.name === "convert_topoboard_to_drawio"));

const mcpCall = runMcp([
  { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } },
  { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "validate_topoboard_snapshot", arguments: { snapshot: sampleSnapshot } } },
]);
const mcpValidation = JSON.parse(mcpCall[1].result.content[0].text);
assert.equal(mcpValidation.ok, true);

const mcpExamples = runMcp([
  { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } },
  { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "list_topoboard_examples", arguments: {} } },
  ...examples.map((example, index) => ({
    jsonrpc: "2.0",
    id: index + 3,
    method: "tools/call",
    params: { name: "get_topoboard_example", arguments: { id: example.id } },
  })),
]);
const mcpExamplesById = new Map(mcpExamples.map((frame) => [frame.id, frame]));
const mcpExampleList = JSON.parse(mcpExamplesById.get(2).result.content[0].text);
assert.equal(mcpExampleList.count, examples.length);
for (let index = 0; index < examples.length; index += 1) {
  const payload = JSON.parse(mcpExamplesById.get(index + 3).result.content[0].text);
  assert.equal(payload.example.id, examples[index].id);
  assert.equal(validateSnapshot(normalizeSnapshot(payload.snapshot)).ok, true);
}

const largeSaasSnapshot = await readExampleSnapshot("large-saas-platform");
const mcpConvert = runMcp([
  { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } },
  { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "convert_topoboard_to_drawio", arguments: { snapshot: largeSaasSnapshot, pageName: "Large SaaS Platform" } } },
]);
const mcpDrawio = JSON.parse(mcpConvert[1].result.content[0].text);
assert.match(mcpDrawio.xml, /Public Web/);
assert.equal(mcpDrawio.report.converted.nodes, largeSaasSnapshot.nodes.length);

console.log("All topoboard checks passed.");

function runCli(args) {
  const result = spawnSync(process.execPath, ["./bin/topoboard.ts", ...args], {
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
