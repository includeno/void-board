import { labelForNode } from "../../../src/core.js";
import {
  FILL_PRESETS,
  NODE_TYPE_DEFS,
  STROKE_PRESETS,
  blocksForSnapshot,
  resolveBlock,
} from "../../../src/registry.js";
import { iconSvg } from "../lib/icons.js";
import { escapeAttr, escapeHtml, numberFrom } from "../lib/template.js";

export function renderInspector({ dom, store, commit }) {
  const node = store.selectedNode();
  const edge = store.selectedEdge();
  if (node) {
    dom.inspectPane.innerHTML = nodeInspectorHtml(store, node);
    wireNodeInspector({ store, commit, node });
  } else if (edge) {
    dom.inspectPane.innerHTML = edgeInspectorHtml(edge);
    wireEdgeInspector({ store, commit, edge });
  } else {
    dom.inspectPane.innerHTML = `<div class="empty-state">Select a node or edge</div>`;
  }
}

export function renderJson({ dom, store }) {
  dom.snapshotInput.value = `${JSON.stringify(store.state.snapshot, null, 2)}\n`;
}

function nodeInspectorHtml(store, node) {
  const data = node.data || {};
  const activeBlock = resolveBlock(store.state.snapshot, data.blockId);
  const blockCards = blocksForSnapshot(store.state.snapshot).map((block) => `
    <button class="block-picker-card ${block.id === activeBlock.id ? "is-selected" : ""}" type="button" data-block-id="${escapeAttr(block.id)}">
      <span class="chip-icon" style="color:${block.accent};background:${block.fill}">${iconSvg(block.id)}</span>
      <span>
        <span class="chip-title">${escapeHtml(block.label)}</span>
        <span class="chip-subtitle">${escapeHtml(block.subtitle)}${block.builtin ? "" : " · Custom"}</span>
      </span>
    </button>
  `).join("");
  return `
    <div class="inspector-form">
      <div class="control">
        <label for="nodeLabel">Label</label>
        <input id="nodeLabel" value="${escapeAttr(labelForNode(node))}" />
      </div>
      <div class="control">
        <label>Type</label>
        <div class="segmented-control" id="nodeTypeGroup">
          ${NODE_TYPE_DEFS.map((type) => `<button class="${node.type === type.id ? "is-active" : ""}" type="button" data-node-type="${type.id}">${type.label}</button>`).join("")}
        </div>
      </div>
      <div class="control">
        <div class="label-row">
          <label for="blockSearch">Block</label>
          <span>${escapeHtml(activeBlock.builtin ? "Built-in" : "Custom")}</span>
        </div>
        <input id="blockSearch" placeholder="Search blocks" value="" />
        <div class="block-picker" id="blockPicker">${blockCards}</div>
      </div>
      <div class="control-grid">
        <div class="control"><label for="nodeX">X</label><input id="nodeX" type="number" value="${Math.round(node.position.x)}" /></div>
        <div class="control"><label for="nodeY">Y</label><input id="nodeY" type="number" value="${Math.round(node.position.y)}" /></div>
        <div class="control"><label for="nodeW">Width</label><input id="nodeW" type="number" min="48" value="${Math.round(node.width)}" /></div>
        <div class="control"><label for="nodeH">Height</label><input id="nodeH" type="number" min="32" value="${Math.round(node.height)}" /></div>
      </div>
      <div class="control">
        <label>Fill</label>
        <div class="swatches" id="fillSwatches">${FILL_PRESETS.map((color) => `<button class="swatch" type="button" data-fill="${color}" style="background:${color}" title="${color}"></button>`).join("")}</div>
      </div>
      <div class="control">
        <label>Stroke</label>
        <div class="swatches" id="strokeSwatches">${STROKE_PRESETS.map((color) => `<button class="swatch" type="button" data-stroke="${color}" style="background:${color}" title="${color}"></button>`).join("")}</div>
      </div>
      <div class="button-grid">
        <button id="frontBtn" type="button">Front</button>
        <button id="backBtn" type="button">Back</button>
      </div>
    </div>
  `;
}

function edgeInspectorHtml(edge) {
  return `
    <div class="inspector-form">
      <div class="control"><label for="edgeLabel">Label</label><input id="edgeLabel" value="${escapeAttr(edge.data?.label || "")}" /></div>
      <div class="control-grid">
        <div class="control"><label>Source</label><input value="${escapeAttr(edge.source)}" disabled /></div>
        <div class="control"><label>Target</label><input value="${escapeAttr(edge.target)}" disabled /></div>
      </div>
      <div class="control">
        <label>Stroke</label>
        <div class="swatches" id="edgeStrokeSwatches">${STROKE_PRESETS.map((color) => `<button class="swatch" type="button" data-stroke="${color}" style="background:${color}" title="${color}"></button>`).join("")}</div>
      </div>
    </div>
  `;
}

function wireNodeInspector({ store, commit, node }) {
  bindInput("#nodeLabel", (value) => commit(() => store.updateSelectedNode({ data: { ...node.data, label: value } }), "Node updated"));
  document.querySelector("#nodeTypeGroup")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-node-type]");
    if (button) commit(() => store.updateSelectedNode({ type: button.dataset.nodeType }), "Node updated");
  });
  document.querySelector("#blockPicker")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-block-id]");
    if (button) commit(() => store.applyBlockToSelected(button.dataset.blockId), "Node updated");
  });
  document.querySelector("#blockSearch")?.addEventListener("input", (event) => {
    const query = event.target.value.trim().toLowerCase();
    document.querySelectorAll("#blockPicker [data-block-id]").forEach((button) => {
      button.hidden = query && !button.textContent.toLowerCase().includes(query);
    });
  });
  bindInput("#nodeX", (value) => commit(() => store.updateSelectedNode({ position: { ...node.position, x: numberFrom(value, node.position.x) } }), "Node updated"));
  bindInput("#nodeY", (value) => commit(() => store.updateSelectedNode({ position: { ...node.position, y: numberFrom(value, node.position.y) } }), "Node updated"));
  bindInput("#nodeW", (value) => commit(() => store.updateSelectedNode({ width: numberFrom(value, node.width), style: { ...node.style, width: numberFrom(value, node.width) } }), "Node updated"));
  bindInput("#nodeH", (value) => commit(() => store.updateSelectedNode({ height: numberFrom(value, node.height), style: { ...node.style, height: numberFrom(value, node.height) } }), "Node updated"));
  document.querySelector("#fillSwatches").addEventListener("click", (event) => {
    const color = event.target?.dataset?.fill;
    if (color) commit(() => store.updateSelectedNode({ style: { ...node.style, backgroundColor: color }, data: { ...node.data, fillColor: color } }), "Node updated");
  });
  document.querySelector("#strokeSwatches").addEventListener("click", (event) => {
    const color = event.target?.dataset?.stroke;
    if (color) commit(() => store.updateSelectedNode({ style: { ...node.style, borderColor: color }, data: { ...node.data, strokeColor: color } }), "Node updated");
  });
  document.querySelector("#frontBtn").addEventListener("click", () => commit(() => store.moveSelectedLayer("front"), "Moved to front"));
  document.querySelector("#backBtn").addEventListener("click", () => commit(() => store.moveSelectedLayer("back"), "Moved to back"));
}

function wireEdgeInspector({ store, commit, edge }) {
  bindInput("#edgeLabel", (value) => commit(() => store.updateSelectedEdge({ data: { ...edge.data, label: value } }), "Edge updated"));
  document.querySelector("#edgeStrokeSwatches").addEventListener("click", (event) => {
    const color = event.target?.dataset?.stroke;
    if (color) commit(() => store.updateSelectedEdge({ style: { ...edge.style, strokeColor: color }, data: { ...edge.data, strokeColor: color } }), "Edge updated");
  });
}

function bindInput(selector, onValue) {
  const element = document.querySelector(selector);
  element.addEventListener("change", () => onValue(element.value));
  element.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && element.tagName !== "TEXTAREA") element.blur();
  });
}
