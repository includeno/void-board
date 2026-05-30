#!/usr/bin/env bun
import { Buffer } from "node:buffer";

import { findExample, listExamples, readExampleSnapshot } from "../examples/catalog";
import { createReport, normalizeSnapshot, validateSnapshot } from "../src/format/core";
import { drawioToTopoBoard, topoboardToDrawio } from "../src/format/drawio";
import { inspectPen } from "../src/format/pen-inspect";

const VERSION = "0.0.21";
const TOOLS = [
  {
    name: "list_topoboard_examples",
    description: "List bundled TopoBoard example snapshots by complexity.",
    inputSchema: {
      type: "object",
      properties: {
        complexity: { type: "string", enum: ["simple", "medium", "complex", "enterprise"] },
      },
    },
  },
  {
    name: "get_topoboard_example",
    description: "Return a bundled TopoBoard example snapshot by id.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        includeSnapshot: { type: "boolean", default: true },
      },
      required: ["id"],
    },
  },
  {
    name: "validate_topoboard_snapshot",
    description: "Validate and normalize a TopoBoard snapshot.",
    inputSchema: {
      type: "object",
      properties: {
        snapshot: { description: "TopoBoard snapshot object or JSON string." },
      },
      required: ["snapshot"],
    },
  },
  {
    name: "convert_topoboard_to_drawio",
    description: "Convert a TopoBoard snapshot into uncompressed draw.io XML.",
    inputSchema: {
      type: "object",
      properties: {
        snapshot: { description: "TopoBoard snapshot object or JSON string." },
        pageName: { type: "string", default: "TopoBoard" },
      },
      required: ["snapshot"],
    },
  },
  {
    name: "convert_drawio_to_topoboard",
    description: "Convert uncompressed draw.io XML into a TopoBoard snapshot.",
    inputSchema: {
      type: "object",
      properties: {
        xml: { type: "string" },
        fileName: { type: "string" },
      },
      required: ["xml"],
    },
  },
  {
    name: "inspect_pen_file",
    description: "Inspect a .pen file payload and report likely format support depth.",
    inputSchema: {
      type: "object",
      properties: {
        content: { type: "string", description: "Text content or base64 bytes." },
        encoding: { type: "string", enum: ["utf8", "base64"], default: "utf8" },
        fileName: { type: "string", default: "sample.pen" },
      },
      required: ["content"],
    },
  },
  {
    name: "convert_pen_to_topoboard",
    description: "Attempt .pen to TopoBoard conversion when the payload is clearly JSON-like; otherwise return an unsupported report.",
    inputSchema: {
      type: "object",
      properties: {
        content: { type: "string", description: "Text content or base64 bytes." },
        encoding: { type: "string", enum: ["utf8", "base64"], default: "utf8" },
        fileName: { type: "string", default: "sample.pen" },
      },
      required: ["content"],
    },
  },
  {
    name: "generate_conversion_report",
    description: "Create a normalized conversion report payload.",
    inputSchema: {
      type: "object",
      properties: {
        sourceFormat: { type: "string" },
        targetFormat: { type: "string" },
        converted: { type: "object" },
        warnings: { type: "array" },
        unsupported: { type: "array" },
        lossiness: { type: "string" },
      },
      required: ["sourceFormat", "targetFormat"],
    },
  },
];

let buffer = Buffer.alloc(0);
let inputEnded = false;
let pendingResponses = 0;

process.stdin.on("data", (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  drainMessages();
});

process.stdin.on("end", () => {
  inputEnded = true;
  maybeExit();
});

function drainMessages() {
  while (true) {
    const headerEnd = buffer.indexOf("\r\n\r\n");
    if (headerEnd < 0) return;
    const header = buffer.slice(0, headerEnd).toString("utf8");
    const match = header.match(/Content-Length:\s*(\d+)/i);
    if (!match) {
      buffer = buffer.slice(headerEnd + 4);
      continue;
    }
    const length = Number(match[1]);
    const bodyStart = headerEnd + 4;
    const bodyEnd = bodyStart + length;
    if (buffer.length < bodyEnd) return;
    const body = buffer.slice(bodyStart, bodyEnd).toString("utf8");
    buffer = buffer.slice(bodyEnd);
    handleMessage(body);
  }
}

function handleMessage(body) {
  let message;
  try {
    message = JSON.parse(body);
  } catch (error) {
    sendError(null, -32700, "Parse error", error.message);
    return;
  }

  if (!("id" in message)) return;

  pendingResponses += 1;
  Promise.resolve(route(message)).then((result) => {
    send({ jsonrpc: "2.0", id: message.id, result });
  }).catch((error) => {
    sendError(message.id, error.code || -32603, error.message || "Internal error", error.details);
  }).finally(() => {
    pendingResponses -= 1;
    maybeExit();
  });
}

async function route(message) {
  const params = message.params || {};
  if (message.method === "initialize") {
    return {
      protocolVersion: params.protocolVersion || "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "topoboard", version: VERSION },
    };
  }
  if (message.method === "ping") return {};
  if (message.method === "tools/list") return { tools: TOOLS };
  if (message.method === "tools/call") return callTool(params.name, params.arguments || {});
  throw rpcError(-32601, `Method not found: ${message.method}`);
}

async function callTool(name, args) {
  if (name === "list_topoboard_examples") {
    const examples = listExamples({ complexity: args.complexity });
    return toolJson({ count: examples.length, examples });
  }

  if (name === "get_topoboard_example") {
    const id = requireString(args.id, "id");
    const example = findExample(id);
    if (!example) throw rpcError(-32602, `Unknown example: ${id}`);
    const snapshot = args.includeSnapshot === false ? undefined : await readExampleSnapshot(id);
    return toolJson({ example, snapshot });
  }

  if (name === "validate_topoboard_snapshot") {
    const snapshot = normalizeSnapshot(parseSnapshotArg(args.snapshot));
    const validation = validateSnapshot(snapshot);
    return toolJson({ ok: validation.ok, snapshot, validation });
  }

  if (name === "convert_topoboard_to_drawio") {
    const result = topoboardToDrawio(parseSnapshotArg(args.snapshot), { pageName: args.pageName || "TopoBoard", preserveTopoBoardMetadata: true });
    return toolJson({ xml: result.xml, report: result.report });
  }

  if (name === "convert_drawio_to_topoboard") {
    const result = drawioToTopoBoard(requireString(args.xml, "xml"), { fileName: args.fileName || "diagram.drawio" });
    return toolJson({ snapshot: result.snapshot, report: result.report });
  }

  if (name === "inspect_pen_file") {
    return toolJson(inspectPen(decodeContent(args), args.fileName || "sample.pen"));
  }

  if (name === "convert_pen_to_topoboard") {
    return toolJson(convertPenToTopoBoard(args));
  }

  if (name === "generate_conversion_report") {
    const report = createReport(String(args.sourceFormat), String(args.targetFormat));
    report.converted = { nodes: 0, edges: 0, groups: 0, ...(args.converted || {}) };
    report.warnings = Array.isArray(args.warnings) ? args.warnings : [];
    report.unsupported = Array.isArray(args.unsupported) ? args.unsupported : [];
    report.lossiness = args.lossiness || report.lossiness;
    return toolJson(report);
  }

  throw rpcError(-32602, `Unknown tool: ${name}`);
}

function convertPenToTopoBoard(args) {
  const bytes = decodeContent(args);
  const inspection = inspectPen(bytes, args.fileName || "sample.pen");
  const report = createReport("pen", "topoboard");
  if (inspection.detectedFormat !== "json") {
    report.unsupported.push({
      objectId: args.fileName || "sample.pen",
      reason: `Detected ${inspection.detectedFormat}; .pen import requires confirmed JSON-like structure in this MVP.`,
      fallback: "Run inspect_pen_file and collect fixtures.",
    });
    report.lossiness = "high";
    return { snapshot: emptySnapshot(), report, inspection };
  }

  let parsed;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    report.unsupported.push({ objectId: args.fileName || "sample.pen", reason: "JSON-like .pen content could not be parsed." });
    report.lossiness = "high";
    return { snapshot: emptySnapshot(), report, inspection };
  }

  const nodes = Array.isArray(parsed.nodes) ? parsed.nodes : Array.isArray(parsed.objects) ? parsed.objects : [];
  const edges = Array.isArray(parsed.edges) ? parsed.edges : Array.isArray(parsed.connectors) ? parsed.connectors : [];
  const snapshot = normalizeSnapshot({
    version: "1",
    nodes: nodes.map((node, index) => ({
      id: String(node.id || `pen-node-${index + 1}`),
      type: node.type === "text" ? "text" : "shape",
      position: { x: Number(node.x || node.left || 80 + index * 180), y: Number(node.y || node.top || 120) },
      width: Number(node.width || 150),
      height: Number(node.height || 72),
      data: { label: String(node.label || node.text || node.name || `Pencil node ${index + 1}`), shape: node.shape === "ellipse" ? "circle" : "rectangle" },
      style: { width: Number(node.width || 150), height: Number(node.height || 72) },
    })),
    edges: edges.map((edge, index) => ({
      id: String(edge.id || `pen-edge-${index + 1}`),
      source: String(edge.source || edge.from || ""),
      target: String(edge.target || edge.to || ""),
      type: "labeled",
      data: { label: String(edge.label || "") },
    })).filter((edge) => edge.source && edge.target),
    groups: [],
    customBlocks: [],
    settings: { importedFrom: args.fileName || "sample.pen", importStatus: "experimental-json" },
  }, { report });
  const validation = validateSnapshot(snapshot);
  report.converted.nodes = snapshot.nodes.length;
  report.converted.edges = snapshot.edges.length;
  if (!validation.ok) {
    report.warnings.push(...validation.errors.map((error) => ({ code: error.code, message: error.message, objectId: error.objectId })));
    report.lossiness = "medium";
  }
  return { snapshot, report, inspection, validation };
}

function parseSnapshotArg(value) {
  if (typeof value === "string") return JSON.parse(value);
  if (value && typeof value === "object") return value;
  throw rpcError(-32602, "snapshot must be an object or JSON string.");
}

function decodeContent(args) {
  const content = requireString(args.content, "content");
  return args.encoding === "base64" ? Buffer.from(content, "base64") : new TextEncoder().encode(content);
}

function requireString(value, field) {
  if (typeof value !== "string") throw rpcError(-32602, `${field} must be a string.`);
  return value;
}

function toolJson(payload) {
  return {
    content: [{ type: "text", text: `${JSON.stringify(payload, null, 2)}\n` }],
  };
}

function emptySnapshot() {
  return { version: "1", nodes: [], edges: [], groups: [], customBlocks: [], settings: {} };
}

function rpcError(code, message, details) {
  const error = new Error(message);
  error.code = code;
  error.details = details;
  return error;
}

function sendError(id, code, message, data) {
  send({ jsonrpc: "2.0", id, error: { code, message, ...(data ? { data } : {}) } });
}

function send(message) {
  const body = JSON.stringify(message);
  process.stdout.write(`Content-Length: ${Buffer.byteLength(body, "utf8")}\r\n\r\n${body}`);
}

function maybeExit() {
  if (inputEnded && pendingResponses === 0) process.exit(0);
}
