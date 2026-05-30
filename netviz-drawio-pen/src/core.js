export const SNAPSHOT_VERSION = "1";

export const NODE_TYPES = new Set([
  "infra",
  "shape",
  "text",
  "step",
  "tunnel",
  "line",
  "image",
  "code",
]);

const DEFAULT_SIZE_BY_TYPE = {
  infra: [160, 78],
  shape: [150, 84],
  text: [180, 58],
  step: [170, 72],
  tunnel: [180, 82],
  line: [160, 16],
  image: [180, 120],
  code: [220, 130],
};

export function createReport(sourceFormat, targetFormat) {
  return {
    sourceFormat,
    targetFormat,
    converted: { nodes: 0, edges: 0, groups: 0 },
    warnings: [],
    unsupported: [],
    lossiness: "none",
  };
}

export function addWarning(report, code, message, objectId) {
  report.warnings.push(objectId ? { code, message, objectId } : { code, message });
  if (report.lossiness === "none") report.lossiness = "low";
}

export function addUnsupported(report, objectId, reason, fallback) {
  report.unsupported.push({ objectId, reason, fallback });
  report.lossiness = fallback ? "medium" : "high";
}

export function normalizeSnapshot(input, options = {}) {
  const report = options.report ?? createReport("netviz", "netviz");
  const source = isObject(input) ? input : {};
  const rawNodes = Array.isArray(source.nodes) ? source.nodes : [];
  const rawEdges = Array.isArray(source.edges) ? source.edges : [];
  const nodeIds = new Set();

  const nodes = rawNodes.map((node, index) => {
    const rawId = stringOrEmpty(node?.id);
    const id = rawId || `node-${index + 1}`;
    if (!rawId) addWarning(report, "NODE_ID_GENERATED", "Generated a missing node id.", id);
    if (nodeIds.has(id)) {
      addWarning(report, "DUPLICATE_NODE_ID", "Duplicate node id found before validation.", id);
    }
    nodeIds.add(id);

    const requestedType = stringOrEmpty(node?.type);
    const type = NODE_TYPES.has(requestedType) ? requestedType : "shape";
    if (requestedType && type !== requestedType) {
      addWarning(report, "NODE_TYPE_FALLBACK", `Unsupported node type '${requestedType}' became shape.`, id);
    }

    const [fallbackWidth, fallbackHeight] = DEFAULT_SIZE_BY_TYPE[type] ?? DEFAULT_SIZE_BY_TYPE.shape;
    const style = isObject(node?.style) ? { ...node.style } : {};
    const data = isObject(node?.data) ? { ...node.data } : {};
    const width = finiteNumber(node?.width, finiteNumber(style.width, fallbackWidth));
    const height = finiteNumber(node?.height, finiteNumber(style.height, fallbackHeight));

    style.width = width;
    style.height = height;

    return {
      id,
      type,
      position: {
        x: finiteNumber(node?.position?.x, index * 210),
        y: finiteNumber(node?.position?.y, index % 2 === 0 ? 80 : 220),
      },
      data,
      style,
      width,
      height,
    };
  });

  const edges = rawEdges.map((edge, index) => {
    const id = stringOrEmpty(edge?.id) || `edge-${index + 1}`;
    const data = isObject(edge?.data) ? { ...edge.data } : {};
    const label = stringOrEmpty(edge?.label) || stringOrEmpty(data.label) || stringOrEmpty(edge?.value);
    if (label) data.label = label;
    return {
      id,
      source: stringOrEmpty(edge?.source),
      target: stringOrEmpty(edge?.target),
      type: stringOrEmpty(edge?.type) || "labeled",
      data,
      style: isObject(edge?.style) ? { ...edge.style } : {},
    };
  });

  const groups = Array.isArray(source.groups)
    ? source.groups.filter((group) => isObject(group) && stringOrEmpty(group.id))
    : [];

  return {
    version: stringOrEmpty(source.version) || SNAPSHOT_VERSION,
    nodes,
    edges,
    groups,
    customBlocks: Array.isArray(source.customBlocks) ? source.customBlocks : [],
    settings: isObject(source.settings) ? source.settings : {},
  };
}

export function validateSnapshot(input) {
  const errors = [];
  const warnings = [];

  if (!isObject(input)) {
    errors.push({ code: "SNAPSHOT_NOT_OBJECT", message: "Snapshot must be a JSON object." });
    return { ok: false, errors, warnings };
  }

  if (!Array.isArray(input.nodes)) {
    errors.push({ code: "NODES_NOT_ARRAY", message: "Snapshot nodes must be an array." });
  }

  if (!Array.isArray(input.edges)) {
    errors.push({ code: "EDGES_NOT_ARRAY", message: "Snapshot edges must be an array." });
  }

  const nodeIds = new Set();
  for (const node of Array.isArray(input.nodes) ? input.nodes : []) {
    if (!isObject(node)) {
      errors.push({ code: "NODE_NOT_OBJECT", message: "Every node must be an object." });
      continue;
    }
    const id = stringOrEmpty(node.id);
    if (!id) {
      errors.push({ code: "NODE_ID_MISSING", message: "Every node must have an id." });
      continue;
    }
    if (nodeIds.has(id)) errors.push({ code: "NODE_ID_DUPLICATE", message: `Duplicate node id '${id}'.`, objectId: id });
    nodeIds.add(id);

    if (!NODE_TYPES.has(stringOrEmpty(node.type))) {
      errors.push({ code: "NODE_TYPE_INVALID", message: `Node '${id}' has an unsupported type.`, objectId: id });
    }
    if (!Number.isFinite(node.position?.x) || !Number.isFinite(node.position?.y)) {
      errors.push({ code: "NODE_POSITION_INVALID", message: `Node '${id}' position must be finite.`, objectId: id });
    }
    const width = finiteNumber(node.width, node.style?.width);
    const height = finiteNumber(node.height, node.style?.height);
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      errors.push({ code: "NODE_SIZE_INVALID", message: `Node '${id}' size must be positive.`, objectId: id });
    }
  }

  const edgeIds = new Set();
  for (const edge of Array.isArray(input.edges) ? input.edges : []) {
    if (!isObject(edge)) {
      errors.push({ code: "EDGE_NOT_OBJECT", message: "Every edge must be an object." });
      continue;
    }
    const id = stringOrEmpty(edge.id);
    if (!id) errors.push({ code: "EDGE_ID_MISSING", message: "Every edge must have an id." });
    if (id && edgeIds.has(id)) errors.push({ code: "EDGE_ID_DUPLICATE", message: `Duplicate edge id '${id}'.`, objectId: id });
    if (id) edgeIds.add(id);

    if (!nodeIds.has(stringOrEmpty(edge.source))) {
      errors.push({ code: "EDGE_SOURCE_MISSING", message: `Edge '${id}' source does not exist.`, objectId: id });
    }
    if (!nodeIds.has(stringOrEmpty(edge.target))) {
      errors.push({ code: "EDGE_TARGET_MISSING", message: `Edge '${id}' target does not exist.`, objectId: id });
    }
  }

  const groupIds = new Set();
  for (const group of Array.isArray(input.groups) ? input.groups : []) {
    const id = stringOrEmpty(group?.id);
    if (!id) {
      warnings.push({ code: "GROUP_ID_MISSING", message: "A group without id was ignored." });
      continue;
    }
    if (groupIds.has(id)) errors.push({ code: "GROUP_ID_DUPLICATE", message: `Duplicate group id '${id}'.`, objectId: id });
    groupIds.add(id);
  }

  return { ok: errors.length === 0, errors, warnings };
}

export function assertValidSnapshot(snapshot) {
  const result = validateSnapshot(snapshot);
  if (result.ok) return snapshot;
  const error = new Error(result.errors.map((item) => item.message).join(" "));
  error.details = result;
  throw error;
}

export function labelForNode(node) {
  return (
    stringOrEmpty(node?.data?.label) ||
    stringOrEmpty(node?.data?.title) ||
    stringOrEmpty(node?.label) ||
    stringOrEmpty(node?.data?.blockId) ||
    stringOrEmpty(node?.type) ||
    "Node"
  );
}

export function finiteNumber(value, fallback = 0) {
  const numeric = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

export function stringOrEmpty(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
