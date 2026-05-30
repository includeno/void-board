import {
  addUnsupported,
  addWarning,
  assertValidSnapshot,
  createReport,
  finiteNumber,
  isObject,
  labelForNode,
  normalizeSnapshot,
  stringOrEmpty,
} from "./core";

const NETWORK_KEYWORDS = [
  ["database", ["database", "db", "postgres", "mysql", "redis", "mongo"]],
  ["firewall", ["firewall", "waf"]],
  ["loadbalancer", ["load balancer", "loadbalancer", "lb", "balancer"]],
  ["proxy", ["proxy", "nginx", "gateway", "ingress"]],
  ["server", ["server", "vm", "host", "compute"]],
  ["container", ["container", "docker", "pod", "kubernetes", "k8s"]],
  ["cloud", ["cloud", "aws", "azure", "gcp"]],
];

const BLOCK_COLORS = {
  server: ["#e8f2ff", "#2463a6"],
  database: ["#e9f7ef", "#20865a"],
  firewall: ["#fff0e6", "#b85c18"],
  proxy: ["#f1edff", "#6d55b8"],
  loadbalancer: ["#e9fbfb", "#1d7c82"],
  container: ["#f5f6fa", "#586170"],
  cloud: ["#eef7ff", "#3178c6"],
};

export function topoboardToDrawio(input, options = {}) {
  const report = createReport("topoboard", "drawio");
  const snapshot = normalizeSnapshot(input, { report });
  assertValidSnapshot(snapshot);

  const pageName = options.pageName || "Page-1";
  const modified = options.modified || new Date().toISOString();
  const cells = [
    '<mxCell id="0"/>',
    '<mxCell id="1" parent="0"/>',
    ...snapshot.nodes.map((node) => nodeToCell(node, options)),
    ...snapshot.edges.map((edge) => edgeToCell(edge)),
  ];

  report.converted.nodes = snapshot.nodes.length;
  report.converted.edges = snapshot.edges.length;
  report.converted.groups = snapshot.groups.length;

  const xml =
    `<mxfile host="topoboard" modified="${escapeXml(modified)}" agent="topoboard" version="0.0.2">` +
    `<diagram id="${escapeXml(idForXml(pageName))}" name="${escapeXml(pageName)}">` +
    '<mxGraphModel dx="1422" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1169" pageHeight="827" math="0" shadow="0">' +
    `<root>${cells.join("")}</root>` +
    "</mxGraphModel></diagram></mxfile>";

  return { xml, snapshot, report };
}

export function drawioToTopoBoard(xml, options = {}) {
  const report = createReport("drawio", "topoboard");
  if (typeof xml !== "string" || !xml.includes("<mxfile")) {
    throw new Error("Input is not an uncompressed draw.io XML document.");
  }
  if (!xml.includes("<mxGraphModel")) {
    addUnsupported(report, "diagram", "Compressed draw.io diagrams are not supported in this MVP.", "Use uncompressed XML export.");
    return { snapshot: emptySnapshot(), report };
  }

  const pageXml = firstGraphModel(xml);
  const cells = parseCells(pageXml);
  const nodes = [];
  const rawEdges = [];

  for (const cell of cells) {
    if (cell.attrs.id === "0" || cell.attrs.id === "1") continue;
    if (cell.attrs.vertex === "1") {
      nodes.push(cellToNode(cell, report));
    } else if (cell.attrs.edge === "1") {
      rawEdges.push(cell);
    }
  }

  const nodeIds = new Set(nodes.map((node) => node.id));
  const edges = [];
  for (const cell of rawEdges) {
    const source = decodeXml(cell.attrs.source || "");
    const target = decodeXml(cell.attrs.target || "");
    if (!nodeIds.has(source) || !nodeIds.has(target)) {
      addUnsupported(report, cell.attrs.id || "edge", "Edge is missing a valid source or target.", "Skipped edge.");
      continue;
    }
    edges.push({
      id: decodeXml(cell.attrs.id || `edge-${edges.length + 1}`),
      source,
      target,
      type: "labeled",
      data: { label: stripHtml(decodeXml(cell.attrs.value || "")) },
      style: styleToEdgeStyle(parseStyle(cell.attrs.style || "")),
    });
  }

  const snapshot = normalizeSnapshot({
    version: "1",
    nodes,
    edges,
    groups: [],
    customBlocks: [],
    settings: { importedFrom: options.fileName || "drawio" },
  }, { report });

  report.converted.nodes = snapshot.nodes.length;
  report.converted.edges = snapshot.edges.length;
  const validation = assertValidSnapshot(snapshot);
  return { snapshot: validation, report };
}

function nodeToCell(node, options) {
  const { fill, stroke, style } = nodeStyle(node);
  const label = labelForNode(node);
  const metadata = options.preserveTopoBoardMetadata === false ? "" : metadataAttrs(node);
  return (
    `<mxCell id="${escapeXml(idForXml(node.id))}" value="${escapeXml(label)}" style="${escapeXml(style)}" vertex="1" parent="1"${metadata}>` +
    `<mxGeometry x="${round(node.position.x)}" y="${round(node.position.y)}" width="${round(node.width || node.style.width)}" height="${round(node.height || node.style.height)}" as="geometry"/>` +
    "</mxCell>"
  );
}

function edgeToCell(edge) {
  const label = stringOrEmpty(edge?.data?.label) || stringOrEmpty(edge?.label);
  const style = edgeStyle(edge);
  return (
    `<mxCell id="${escapeXml(idForXml(edge.id))}" value="${escapeXml(label)}" style="${escapeXml(style)}" edge="1" parent="1" source="${escapeXml(idForXml(edge.source))}" target="${escapeXml(idForXml(edge.target))}">` +
    '<mxGeometry relative="1" as="geometry"/>' +
    "</mxCell>"
  );
}

function nodeStyle(node) {
  const blockId = stringOrEmpty(node.data?.blockId).toLowerCase();
  const [defaultFill, defaultStroke] = BLOCK_COLORS[blockId] ?? ["#f8fafc", "#475569"];
  const fill = colorFrom(node.data?.fillColor, node.style?.backgroundColor, node.style?.background, defaultFill);
  const stroke = colorFrom(node.data?.strokeColor, node.style?.borderColor, defaultStroke);
  const font = colorFrom(node.data?.fontColor, node.style?.color, "#172033");

  if (node.type === "text") {
    return { fill, stroke, style: `text;html=1;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;whiteSpace=wrap;fontColor=${font};` };
  }
  if (node.type === "image" && stringOrEmpty(node.data?.src)) {
    return { fill, stroke, style: `shape=image;html=1;image=${encodeURIComponent(node.data.src)};verticalLabelPosition=bottom;verticalAlign=top;` };
  }
  if (node.type === "shape" && node.data?.shape === "circle") {
    return { fill, stroke, style: `ellipse;whiteSpace=wrap;html=1;fillColor=${fill};strokeColor=${stroke};fontColor=${font};` };
  }
  if (node.type === "shape" && node.data?.shape === "diamond") {
    return { fill, stroke, style: `rhombus;whiteSpace=wrap;html=1;fillColor=${fill};strokeColor=${stroke};fontColor=${font};` };
  }
  if (blockId === "database") {
    return { fill, stroke, style: `shape=cylinder;whiteSpace=wrap;html=1;boundedLbl=1;backgroundOutline=1;size=15;fillColor=${fill};strokeColor=${stroke};fontColor=${font};` };
  }
  return { fill, stroke, style: `rounded=1;whiteSpace=wrap;html=1;arcSize=10;fillColor=${fill};strokeColor=${stroke};fontColor=${font};` };
}

function edgeStyle(edge) {
  const stroke = colorFrom(edge?.data?.strokeColor, edge?.style?.stroke, edge?.style?.strokeColor, "#44546a");
  const dashed = edge?.data?.lineStyle === "dashed" || edge?.style?.strokeDasharray ? "dashed=1;" : "";
  return `endArrow=block;html=1;rounded=0;strokeWidth=2;strokeColor=${stroke};${dashed}`;
}

function cellToNode(cell, report) {
  const style = parseStyle(cell.attrs.style || "");
  const geometry = cell.geometry;
  const label = stripHtml(decodeXml(cell.attrs.value || ""));
  const id = decodeXml(cell.attrs.id || `node-${Math.random().toString(16).slice(2)}`);
  const metadataType = decodeXml(cell.attrs.topoboardType || "");
  const metadata = parseMetadata(cell.attrs.topoboardData);
  const metadataBlockId = stringOrEmpty(cell.attrs.topoboardBlockId) || stringOrEmpty(metadata?.data?.blockId);
  const inferred = inferNodeType(style, label, metadataType);

  if (inferred.warning) addWarning(report, "NODE_TYPE_INFERRED", inferred.warning, id);
  if (inferred.fallback) addUnsupported(report, id, inferred.fallback, "shape node");

  return {
    id,
    type: inferred.type,
    position: {
      x: finiteNumber(geometry.x, 0),
      y: finiteNumber(geometry.y, 0),
    },
    width: finiteNumber(geometry.width, 150),
    height: finiteNumber(geometry.height, 84),
    data: {
      ...(isObject(metadata?.data) ? metadata.data : {}),
      label,
      blockId: inferred.blockId || metadataBlockId,
      shape: inferred.shape || metadata?.data?.shape,
      rawDrawioStyle: cell.attrs.style || "",
    },
    style: {
      width: finiteNumber(geometry.width, 150),
      height: finiteNumber(geometry.height, 84),
      backgroundColor: style.fillColor,
      borderColor: style.strokeColor,
      color: style.fontColor,
    },
  };
}

function inferNodeType(style, label, metadataType) {
  if (metadataType) {
    return {
      type: metadataType,
      blockId: metadataType === "infra" ? "server" : undefined,
      shape: metadataType === "shape" ? "rectangle" : undefined,
    };
  }
  const haystack = `${label} ${Object.entries(style).map(([key, value]) => `${key} ${value}`).join(" ")}`.toLowerCase();
  for (const [blockId, words] of NETWORK_KEYWORDS) {
    if (words.some((word) => haystack.includes(word))) return { type: "infra", blockId };
  }
  if (style.shape === "image" || style.shape?.includes("image")) return { type: "image" };
  if (style.shape === "ellipse") return { type: "shape", shape: "circle" };
  if (style.shape === "rhombus") return { type: "shape", shape: "diamond" };
  if (style.text === "1" || style.strokeColor === "none" || style.fillColor === "none") return { type: "text" };
  return { type: "shape", shape: "rectangle", fallback: "Unknown draw.io vertex style." };
}

function styleToEdgeStyle(style) {
  return {
    strokeColor: style.strokeColor,
    strokeDasharray: style.dashed === "1" ? "6 4" : undefined,
  };
}

function metadataAttrs(node) {
  const data = escapeXml(JSON.stringify({ data: node.data, type: node.type }));
  const blockId = stringOrEmpty(node.data?.blockId);
  return ` topoboardType="${escapeXml(node.type)}"${blockId ? ` topoboardBlockId="${escapeXml(blockId)}"` : ""} topoboardDataVersion="1" topoboardData="${data}"`;
}

function parseCells(xml) {
  const cells = [];
  const cellPattern = /<mxCell\b([^>]*?)(?:\/>|>([\s\S]*?)<\/mxCell>)/g;
  let match;
  while ((match = cellPattern.exec(xml))) {
    const attrs = parseAttrs(match[1] || "");
    const body = match[2] || "";
    const geometryMatch = body.match(/<mxGeometry\b([^>]*?)\/?>/);
    cells.push({ attrs, geometry: parseAttrs(geometryMatch?.[1] || "") });
  }
  return cells;
}

function firstGraphModel(xml) {
  const match = xml.match(/<mxGraphModel\b[\s\S]*?<\/mxGraphModel>/);
  return match ? match[0] : xml;
}

function parseAttrs(value) {
  const attrs = {};
  const attrPattern = /([A-Za-z_:][-A-Za-z0-9_:.]*)="([^"]*)"/g;
  let match;
  while ((match = attrPattern.exec(value))) attrs[match[1]] = decodeXml(match[2]);
  return attrs;
}

function parseStyle(style) {
  const out = {};
  for (const part of style.split(";")) {
    if (!part) continue;
    const [key, ...rest] = part.split("=");
    out[key] = rest.length > 0 ? rest.join("=") : "1";
  }
  return out;
}

function parseMetadata(value) {
  if (!value) return null;
  try {
    return JSON.parse(decodeXml(value));
  } catch {
    return null;
  }
}

function colorFrom(...values) {
  for (const value of values) {
    const candidate = stringOrEmpty(value);
    if (candidate && !/[;"'{}<>]/.test(candidate)) return candidate;
  }
  return "#f8fafc";
}

function stripHtml(value) {
  return decodeXml(String(value).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function decodeXml(value) {
  return String(value)
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

function idForXml(value) {
  return String(value).replace(/[<>"'&]/g, "_");
}

function round(value) {
  return Math.round(finiteNumber(value, 0) * 100) / 100;
}

function emptySnapshot() {
  return { version: "1", nodes: [], edges: [], groups: [], customBlocks: [], settings: {} };
}
