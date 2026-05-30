import { labelForNode } from "../../format/core";
import { normalizeColor, resolveBlock } from "../../blocks/registry";
import { iconSvg } from "../../blocks/icons";
import { escapeAttr, escapeHtml } from "../../lib/template";

const GRID_SIZE = 24;

export function renderNodes({ dom, store, commit, renderAll, renderDragFrame, updateStatus }) {
  const { state } = store;
  dom.nodeLayer.innerHTML = state.snapshot.nodes.map((node) => {
    const data = node.data || {};
    const selected = node.id === state.selectedNodeId ? "is-selected" : "";
    const connectSource = node.id === state.connectSourceId ? "is-connect-source" : "";
    const typeClass = classNameForType(node.type);
    const fill = nodeFill(state.snapshot, node);
    const stroke = nodeStroke(state.snapshot, node);
    const color = node.type === "code" ? "#f8fafc" : "#172033";
    return `
      <div class="diagram-node type-${typeClass} ${selected} ${connectSource}" data-node-id="${escapeAttr(node.id)}" data-shape="${escapeAttr(data.shape || "")}" style="left:${node.position.x}px;top:${node.position.y}px;width:${node.width}px;height:${node.height}px;background:${fill};border-color:${stroke};color:${color}">
        ${node.type === "text" ? "" : `<span class="node-icon">${iconSvg(data.blockId || node.type)}</span>`}
        <span>
          <span class="node-title">${escapeHtml(labelForNode(node))}</span>
          ${node.type === "text" ? "" : `<span class="node-subtitle">${escapeHtml(subtitleFor(state.snapshot, node))}</span>`}
        </span>
      </div>
    `;
  }).join("");

  if (state.viewMode === "preview") return;

  dom.nodeLayer.querySelectorAll("[data-node-id]").forEach((element) => {
    element.addEventListener("pointerdown", (event) => startNodePointer({ event, id: element.dataset.nodeId, store, renderAll, renderDragFrame, updateStatus }));
    element.addEventListener("click", (event) => {
      event.stopPropagation();
      handleNodeClick({ id: element.dataset.nodeId, store, commit, renderAll, updateStatus });
    });
  });
}

export function nodeStroke(snapshot, node) {
  if (node.type === "text") return "transparent";
  return normalizeColor(node.data?.strokeColor || node.style?.borderColor, resolveBlock(snapshot, node.data?.blockId)?.accent || "#2463a6");
}

function startNodePointer({ event, id, store, renderAll, renderDragFrame, updateStatus }) {
  if (store.state.viewMode === "preview" || store.state.mode === "connect" || event.button !== 0) return;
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
  if (store.state.viewMode === "preview") return;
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
  return normalizeColor(node.data?.fillColor || node.style?.backgroundColor, resolveBlock(snapshot, node.data?.blockId)?.fill || "#e8f2ff");
}

function classNameForType(type) {
  return String(type || "shape").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "shape";
}
