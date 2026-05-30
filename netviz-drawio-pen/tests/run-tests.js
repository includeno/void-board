import assert from "node:assert/strict";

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

console.log("All netviz-drawio-pen checks passed.");
