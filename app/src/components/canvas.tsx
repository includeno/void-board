import { renderEdges } from "./edges/edge-view";
import { nodeStroke, renderNodes } from "./nodes/node-view";

const FIT_PADDING = 96;
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 2.6;

export function renderCanvas({ dom, store, commit, renderAll, renderDragFrame, updateStatus }) {
  const { state } = store;
  document.documentElement.style.setProperty("--zoom", String(state.zoom));
  document.documentElement.style.setProperty("--pan-x", `${state.pan.x}px`);
  document.documentElement.style.setProperty("--pan-y", `${state.pan.y}px`);
  if (document.activeElement !== dom.zoomSlider) dom.zoomSlider.value = String(Math.round(state.zoom * 100));
  dom.canvasViewport.classList.toggle("no-grid", !state.showGrid);
  dom.miniMap.classList.toggle("is-hidden", !state.showMiniMap);
  renderEdges({ dom, store, renderAll });
  renderNodes({ dom, store, commit, renderAll, renderDragFrame, updateStatus });
  renderMiniMap({ dom, store });
}

export function fitCanvas(dom, state) {
  const bounds = diagramBounds(state.snapshot.nodes);
  if (!bounds) return;
  const viewport = dom.canvasViewport.getBoundingClientRect();
  const availableWidth = Math.max(1, viewport.width - FIT_PADDING * 2);
  const availableHeight = Math.max(1, viewport.height - FIT_PADDING * 2);
  const zoom = clamp(Math.min(availableWidth / bounds.width, availableHeight / bounds.height), MIN_ZOOM, MAX_ZOOM);
  state.zoom = zoom;
  state.pan = {
    x: (viewport.width - bounds.width * zoom) / 2 - bounds.minX * zoom,
    y: (viewport.height - bounds.height * zoom) / 2 - bounds.minY * zoom,
  };
}

export function zoomCanvasAt(dom, state, point, nextZoom) {
  const zoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
  const previousZoom = state.zoom || 1;
  const pan = state.pan || { x: 0, y: 0 };
  const worldX = (point.x - pan.x) / previousZoom;
  const worldY = (point.y - pan.y) / previousZoom;
  state.zoom = zoom;
  state.pan = {
    x: point.x - worldX * zoom,
    y: point.y - worldY * zoom,
  };
}

function diagramBounds(nodes) {
  if (!nodes.length) return null;
  const bounds = nodes.reduce((acc, node) => ({
    minX: Math.min(acc.minX, node.position.x),
    minY: Math.min(acc.minY, node.position.y),
    maxX: Math.max(acc.maxX, node.position.x + node.width),
    maxY: Math.max(acc.maxY, node.position.y + node.height),
  }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
  return {
    ...bounds,
    width: Math.max(1, bounds.maxX - bounds.minX),
    height: Math.max(1, bounds.maxY - bounds.minY),
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function renderMiniMap({ dom, store }) {
  const nodes = store.state.snapshot.nodes;
  if (!nodes.length) {
    dom.miniMap.innerHTML = "";
    return;
  }
  const bounds = diagramBounds(nodes);
  const scale = Math.min(100 / bounds.width, 52 / bounds.height);
  dom.miniMap.innerHTML = nodes.map((node) => `
    <span class="mini-node" style="left:${9 + (node.position.x - bounds.minX) * scale}px;top:${9 + (node.position.y - bounds.minY) * scale}px;width:${Math.max(3, node.width * scale)}px;height:${Math.max(3, node.height * scale)}px;background:${nodeStroke(store.state.snapshot, node)}"></span>
  `).join("");
}
