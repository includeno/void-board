import { renderEdges } from "./edges/edge-view";
import { nodeStroke, renderNodes } from "./nodes/node-view";

export function renderCanvas({ dom, store, commit, renderAll, renderDragFrame, updateStatus }) {
  const { state } = store;
  document.documentElement.style.setProperty("--zoom", String(state.zoom));
  dom.canvasViewport.classList.toggle("no-grid", !state.showGrid);
  dom.miniMap.classList.toggle("is-hidden", !state.showMiniMap);
  renderEdges({ dom, store, renderAll });
  renderNodes({ dom, store, commit, renderAll, renderDragFrame, updateStatus });
  renderMiniMap({ dom, store });
}

export function fitCanvas(dom, state) {
  const nodes = state.snapshot.nodes;
  if (!nodes.length) return;
  const minX = Math.min(...nodes.map((node) => node.position.x));
  const minY = Math.min(...nodes.map((node) => node.position.y));
  dom.canvasViewport.scrollTo({
    left: Math.max(0, (minX - 120) * state.zoom),
    top: Math.max(0, (minY - 120) * state.zoom),
    behavior: "smooth",
  });
}

function renderMiniMap({ dom, store }) {
  const nodes = store.state.snapshot.nodes;
  if (!nodes.length) {
    dom.miniMap.innerHTML = "";
    return;
  }
  const bounds = nodes.reduce((acc, node) => ({
    minX: Math.min(acc.minX, node.position.x),
    minY: Math.min(acc.minY, node.position.y),
    maxX: Math.max(acc.maxX, node.position.x + node.width),
    maxY: Math.max(acc.maxY, node.position.y + node.height),
  }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
  const width = Math.max(1, bounds.maxX - bounds.minX);
  const height = Math.max(1, bounds.maxY - bounds.minY);
  const scale = Math.min(130 / width, 74 / height);
  dom.miniMap.innerHTML = nodes.map((node) => `
    <span class="mini-node" style="left:${10 + (node.position.x - bounds.minX) * scale}px;top:${10 + (node.position.y - bounds.minY) * scale}px;width:${Math.max(3, node.width * scale)}px;height:${Math.max(3, node.height * scale)}px;background:${nodeStroke(store.state.snapshot, node)}"></span>
  `).join("");
}
