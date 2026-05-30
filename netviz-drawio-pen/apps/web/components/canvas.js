import { labelForNode } from "../../../src/core.js";
import { resolveBlock } from "../../../src/registry.js";
import { iconSvg } from "../lib/icons.js";
import { escapeAttr, escapeHtml } from "../lib/template.js";

const GRID_SIZE = 24;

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

function renderNodes({ dom, store, commit, renderAll, renderDragFrame, updateStatus }) {
  const { state } = store;
  dom.nodeLayer.innerHTML = state.snapshot.nodes.map((node) => {
    const data = node.data || {};
    const selected = node.id === state.selectedNodeId ? "is-selected" : "";
    const connectSource = node.id === state.connectSourceId ? "is-connect-source" : "";
    const fill = nodeFill(state.snapshot, node);
    const stroke = nodeStroke(state.snapshot, node);
    const color = node.type === "code" ? "#f8fafc" : "#172033";
    return `
      <div class="diagram-node type-${node.type} ${selected} ${connectSource}" data-node-id="${escapeAttr(node.id)}" data-shape="${escapeAttr(data.shape || "")}" style="left:${node.position.x}px;top:${node.position.y}px;width:${node.width}px;height:${node.height}px;background:${fill};border-color:${stroke};color:${color}">
        ${node.type === "text" ? "" : `<span class="node-icon">${iconSvg(data.blockId || node.type)}</span>`}
        <span>
          <span class="node-title">${escapeHtml(labelForNode(node))}</span>
          ${node.type === "text" ? "" : `<span class="node-subtitle">${escapeHtml(subtitleFor(state.snapshot, node))}</span>`}
        </span>
      </div>
    `;
  }).join("");

  dom.nodeLayer.querySelectorAll("[data-node-id]").forEach((element) => {
    element.addEventListener("pointerdown", (event) => startNodePointer({ event, id: element.dataset.nodeId, store, renderAll, renderDragFrame, updateStatus }));
    element.addEventListener("click", (event) => {
      event.stopPropagation();
      handleNodeClick({ id: element.dataset.nodeId, store, commit, renderAll, updateStatus });
    });
  });
}

function renderEdges({ dom, store, renderAll }) {
  const { state } = store;
  const marker = `
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#44546a"></path>
      </marker>
    </defs>
  `;
  const nodeById = new Map(state.snapshot.nodes.map((node) => [node.id, node]));
  const paths = state.snapshot.edges.map((edge) => {
    const source = nodeById.get(edge.source);
    const target = nodeById.get(edge.target);
    if (!source || !target) return "";
    const sx = source.position.x + source.width;
    const sy = source.position.y + source.height / 2;
    const tx = target.position.x;
    const ty = target.position.y + target.height / 2;
    const dx = Math.max(80, Math.abs(tx - sx) / 2);
    const path = `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`;
    const midX = (sx + tx) / 2;
    const midY = (sy + ty) / 2 - 10;
    const selected = edge.id === state.selectedEdgeId ? "is-selected" : "";
    const stroke = edge.data?.strokeColor || edge.style?.strokeColor || "#44546a";
    const label = edge.data?.label || "";
    return `
      <path class="edge-hit ${selected}" data-edge-id="${escapeAttr(edge.id)}" d="${path}"></path>
      <path class="edge-path ${selected}" d="${path}" marker-end="url(#arrow)" style="stroke:${stroke}"></path>
      ${label ? `<text class="edge-label" x="${midX}" y="${midY}" text-anchor="middle">${escapeHtml(label)}</text>` : ""}
    `;
  }).join("");
  dom.edgeLayer.innerHTML = marker + paths;
  dom.edgeLayer.querySelectorAll("[data-edge-id]").forEach((element) => {
    element.addEventListener("click", (event) => {
      event.stopPropagation();
      store.selectEdge(element.dataset.edgeId);
      store.setInspectorTab("inspect");
      renderAll();
    });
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

function startNodePointer({ event, id, store, renderAll, renderDragFrame, updateStatus }) {
  if (store.state.mode === "connect") return;
  event.preventDefault();
  event.stopPropagation();
  const node = store.startNodeMove(id);
  if (!node) return;
  const start = { x: event.clientX, y: event.clientY, nodeX: node.position.x, nodeY: node.position.y };
  const onMove = (moveEvent) => {
    const dx = (moveEvent.clientX - start.x) / store.state.zoom;
    const dy = (moveEvent.clientY - start.y) / store.state.zoom;
    let x = start.nodeX + dx;
    let y = start.nodeY + dy;
    if (store.state.snap) {
      x = Math.round(x / GRID_SIZE) * GRID_SIZE;
      y = Math.round(y / GRID_SIZE) * GRID_SIZE;
    }
    store.moveNode(id, { x, y });
    renderDragFrame();
  };
  const onUp = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    updateStatus("Moved " + labelForNode(node));
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  renderAll();
}

function handleNodeClick({ id, store, commit, renderAll, updateStatus }) {
  if (store.state.mode === "connect") {
    if (!store.state.connectSourceId) {
      store.beginConnect(id);
      updateStatus("Choose target node");
      renderAll();
      return;
    }
    commit(() => store.finishConnect(id), "Edge created");
    return;
  }
  store.selectNode(id);
  store.setInspectorTab("inspect");
  renderAll();
}

function subtitleFor(snapshot, node) {
  if (node.type === "infra") return resolveBlock(snapshot, node.data?.blockId)?.subtitle || node.data?.blockId || "Infrastructure";
  if (node.type === "code") return "Snippet";
  if (node.type === "step") return "Workflow step";
  if (node.type === "tunnel") return "Network path";
  return node.type;
}

function nodeFill(snapshot, node) {
  if (node.type === "code") return "#172033";
  if (node.type === "text") return "transparent";
  return node.data?.fillColor || node.style?.backgroundColor || resolveBlock(snapshot, node.data?.blockId)?.fill || "#e8f2ff";
}

function nodeStroke(snapshot, node) {
  if (node.type === "text") return "transparent";
  return node.data?.strokeColor || node.style?.borderColor || resolveBlock(snapshot, node.data?.blockId)?.accent || "#2463a6";
}
