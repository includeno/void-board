export const CORE_BLOCKS = [
  { id: "server", label: "Server", subtitle: "Linux host", accent: "#1d65a6", fill: "#e8f2ff", builtin: true },
  { id: "loadbalancer", label: "Load Balancer", subtitle: "L4 / L7", accent: "#1b7c63", fill: "#e9f7ef", builtin: true },
  { id: "firewall", label: "Firewall", subtitle: "Perimeter", accent: "#a33b3b", fill: "#fff0e6", builtin: true },
  { id: "proxy", label: "Proxy", subtitle: "Forward / reverse", accent: "#6d55b8", fill: "#f1edff", builtin: true },
  { id: "container", label: "Container", subtitle: "Runtime unit", accent: "#036985", fill: "#e9fbfb", builtin: true },
  { id: "database", label: "Database", subtitle: "Postgres / MySQL", accent: "#a86216", fill: "#fff7df", builtin: true },
  { id: "service-provider", label: "Service Provider", subtitle: "External system", accent: "#0f766e", fill: "#e8f7f3", builtin: true },
];

export const SHAPE_BLOCKS = [
  { type: "shape", shape: "rectangle", label: "Rectangle", subtitle: "Generic block" },
  { type: "shape", shape: "circle", label: "Circle", subtitle: "Boundary or service" },
  { type: "text", label: "Text", subtitle: "Annotation" },
  { type: "step", label: "Step", subtitle: "Numbered action" },
  { type: "tunnel", label: "Tunnel", subtitle: "Network path" },
  { type: "code", label: "Code", subtitle: "Snippet note" },
];

export const NODE_TYPE_DEFS = [
  { id: "infra", label: "Infra" },
  { id: "shape", label: "Shape" },
  { id: "text", label: "Text" },
  { id: "step", label: "Step" },
  { id: "tunnel", label: "Tunnel" },
  { id: "code", label: "Code" },
];

export const FILL_PRESETS = ["#e8f2ff", "#e9f7ef", "#fff0e6", "#f1edff", "#e9fbfb", "#fff7df", "#f8fafc", "#172033"];
export const STROKE_PRESETS = ["#2463a6", "#20865a", "#b85c18", "#6d55b8", "#1d7c82", "#a86216", "#475569", "#111827"];

export function blocksForSnapshot(snapshot) {
  const customBlocks = Array.isArray(snapshot?.customBlocks) ? snapshot.customBlocks : [];
  return [...CORE_BLOCKS, ...customBlocks.map(normalizeCustomBlock).filter(Boolean)];
}

export function customBlocksForSnapshot(snapshot) {
  return blocksForSnapshot(snapshot).filter((block) => !block.builtin);
}

export function resolveBlock(snapshot, blockId) {
  const id = String(blockId || "").trim();
  return blocksForSnapshot(snapshot).find((block) => block.id === id) || CORE_BLOCKS[0];
}

export function blockExists(snapshot, blockId) {
  return blocksForSnapshot(snapshot).some((block) => block.id === blockId);
}

export function createCustomBlock(snapshot, input) {
  const label = clean(input?.label) || "Custom Block";
  const baseId = slugify(input?.id || label) || "custom-block";
  const block = {
    id: uniqueBlockId(snapshot, baseId),
    label,
    subtitle: clean(input?.subtitle) || "Custom",
    accent: normalizeColor(input?.accent, "#475569"),
    fill: normalizeColor(input?.fill, "#f8fafc"),
    builtin: false,
  };
  return block;
}

function normalizeCustomBlock(block) {
  if (!block || typeof block !== "object") return null;
  const id = slugify(block.id);
  if (!id) return null;
  return {
    id,
    label: clean(block.label) || id,
    subtitle: clean(block.subtitle) || "Custom",
    accent: normalizeColor(block.accent || block.borderColor, "#475569"),
    fill: normalizeColor(block.fill || block.bgColor, "#f8fafc"),
    builtin: false,
  };
}

function uniqueBlockId(snapshot, baseId) {
  const used = new Set(blocksForSnapshot(snapshot).map((block) => block.id));
  if (!used.has(baseId)) return baseId;
  let index = 2;
  while (used.has(`${baseId}-${index}`)) index += 1;
  return `${baseId}-${index}`;
}

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function clean(value) {
  return String(value || "").trim();
}

export function normalizeColor(value, fallback) {
  const color = clean(value);
  if (!color) return fallback;
  if (/[;"'{}<>]/.test(color)) return fallback;
  if (globalThis.CSS?.supports?.("color", color)) return color;
  const safeColor =
    /^#[0-9a-f]{3,8}$/i.test(color) ||
    /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([a-z0-9#%.,/ +*-]+\)$/i.test(color) ||
    /^var\(--[a-z0-9_-]+(?:,\s*[a-z0-9#%.,/ +*-]+)?\)$/i.test(color) ||
    /^[a-z]+$/i.test(color);
  return safeColor ? color : fallback;
}
