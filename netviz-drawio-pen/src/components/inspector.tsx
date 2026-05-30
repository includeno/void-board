import { labelForNode } from "../format/core";
import {
  FILL_PRESETS,
  NODE_TYPE_DEFS,
  STROKE_PRESETS,
  blocksForSnapshot,
  normalizeColor,
  resolveBlock,
} from "../blocks/registry";
import { iconSvg } from "../blocks/icons";
import { escapeAttr, escapeHtml, numberFrom } from "../lib/template";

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
  const activeType = NODE_TYPE_DEFS.some((type) => type.id === node.type) ? "Built-in" : "Custom";
  const fillValue = normalizeColor(data.fillColor || node.style?.backgroundColor, activeBlock.fill || "#e8f2ff");
  const strokeValue = normalizeColor(data.strokeColor || node.style?.borderColor, activeBlock.accent || "#2463a6");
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
        <div class="label-row">
          <label for="nodeTypeCustom">Type</label>
          <span>${escapeHtml(activeType)}</span>
        </div>
        <div class="segmented-control" id="nodeTypeGroup">
          ${NODE_TYPE_DEFS.map((type) => `<button class="${node.type === type.id ? "is-active" : ""}" type="button" data-node-type="${type.id}">${type.label}</button>`).join("")}
        </div>
        <input id="nodeTypeCustom" spellcheck="false" value="${escapeAttr(node.type || "")}" placeholder="custom-service-type" />
      </div>
      <div class="control">
        <div class="label-row">
          <label for="blockSearch">Block</label>
          <span>${escapeHtml(activeBlock.builtin ? "Built-in" : "Custom")}</span>
        </div>
        <input id="blockSearch" placeholder="Search blocks" value="" />
        <div class="block-picker" id="blockPicker">${blockCards}</div>
        <div class="custom-block-editor">
          <div class="label-row">
            <label for="inspectorBlockLabel">Custom Block</label>
            <span>Create + apply</span>
          </div>
          <div class="custom-block-fields">
            <input id="inspectorBlockLabel" placeholder="Name" value="${escapeAttr(labelForNode(node))}" />
            <details class="advanced-options">
              <summary>Advanced</summary>
              <input id="inspectorBlockId" spellcheck="false" placeholder="id, e.g. payment-api" value="${escapeAttr(activeBlock.builtin ? "" : activeBlock.id)}" />
              <input id="inspectorBlockSubtitle" placeholder="Subtitle" value="${escapeAttr(activeBlock.builtin ? "" : activeBlock.subtitle)}" />
              <input id="inspectorBlockFill" spellcheck="false" placeholder="Fill, e.g. #e8f2ff / hsl() / var()" value="${escapeAttr(fillValue)}" />
              <input id="inspectorBlockAccent" spellcheck="false" placeholder="Stroke, e.g. #2463a6 / rgb()" value="${escapeAttr(strokeValue)}" />
            </details>
            <button id="inspectorCreateBlockBtn" type="button">Create + Apply</button>
          </div>
        </div>
      </div>
      <div class="control-grid">
        <div class="control"><label for="nodeX">X</label><input id="nodeX" type="number" value="${Math.round(node.position.x)}" /></div>
        <div class="control"><label for="nodeY">Y</label><input id="nodeY" type="number" value="${Math.round(node.position.y)}" /></div>
        <div class="control"><label for="nodeW">Width</label><input id="nodeW" type="number" min="48" value="${Math.round(node.width)}" /></div>
        <div class="control"><label for="nodeH">Height</label><input id="nodeH" type="number" min="32" value="${Math.round(node.height)}" /></div>
      </div>
      ${colorControlHtml({ id: "fill", label: "Fill", value: fillValue, presets: FILL_PRESETS })}
      ${colorControlHtml({ id: "stroke", label: "Stroke", value: strokeValue, presets: STROKE_PRESETS })}
      <div class="button-grid">
        <button id="frontBtn" type="button">Front</button>
        <button id="backBtn" type="button">Back</button>
      </div>
    </div>
  `;
}

function edgeInspectorHtml(edge) {
  const strokeValue = normalizeColor(edge.data?.strokeColor || edge.style?.strokeColor, "#44546a");
  return `
    <div class="inspector-form">
      <div class="control"><label for="edgeLabel">Label</label><input id="edgeLabel" value="${escapeAttr(edge.data?.label || "")}" /></div>
      <div class="control-grid">
        <div class="control"><label>Source</label><input value="${escapeAttr(edge.source)}" disabled /></div>
        <div class="control"><label>Target</label><input value="${escapeAttr(edge.target)}" disabled /></div>
      </div>
      ${colorControlHtml({ id: "edgeStroke", label: "Stroke", value: strokeValue, presets: STROKE_PRESETS })}
    </div>
  `;
}

function wireNodeInspector({ store, commit, node }) {
  bindInput("#nodeLabel", (value) => commit(() => store.updateSelectedNode({ data: { ...node.data, label: value } }), "Node updated"));
  bindInput("#nodeTypeCustom", (value) => commit(() => store.updateSelectedNode({ type: value.trim() || "shape" }), "Node updated"));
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
  document.querySelector("#inspectorCreateBlockBtn")?.addEventListener("click", () => {
    commit(() => store.createAndApplyBlockToSelected({
      id: valueFrom("#inspectorBlockId"),
      label: valueFrom("#inspectorBlockLabel") || labelForNode(node),
      subtitle: valueFrom("#inspectorBlockSubtitle") || node.type,
      fill: valueFrom("#inspectorBlockFill") || node.data?.fillColor || node.style?.backgroundColor,
      accent: valueFrom("#inspectorBlockAccent") || node.data?.strokeColor || node.style?.borderColor,
    }), "Custom block applied");
  });
  bindInput("#nodeX", (value) => commit(() => store.updateSelectedNode({ position: { ...node.position, x: numberFrom(value, node.position.x) } }), "Node updated"));
  bindInput("#nodeY", (value) => commit(() => store.updateSelectedNode({ position: { ...node.position, y: numberFrom(value, node.position.y) } }), "Node updated"));
  bindInput("#nodeW", (value) => commit(() => store.updateSelectedNode({ width: numberFrom(value, node.width), style: { ...node.style, width: numberFrom(value, node.width) } }), "Node updated"));
  bindInput("#nodeH", (value) => commit(() => store.updateSelectedNode({ height: numberFrom(value, node.height), style: { ...node.style, height: numberFrom(value, node.height) } }), "Node updated"));
  wireColorControl("fill", node.data?.fillColor || node.style?.backgroundColor || "#e8f2ff", (color) => {
    commit(() => store.updateSelectedNode({ style: { ...node.style, backgroundColor: color }, data: { ...node.data, fillColor: color } }), "Node updated");
  });
  wireColorControl("stroke", node.data?.strokeColor || node.style?.borderColor || "#2463a6", (color) => {
    commit(() => store.updateSelectedNode({ style: { ...node.style, borderColor: color }, data: { ...node.data, strokeColor: color } }), "Node updated");
  });
  document.querySelector("#frontBtn").addEventListener("click", () => commit(() => store.moveSelectedLayer("front"), "Moved to front"));
  document.querySelector("#backBtn").addEventListener("click", () => commit(() => store.moveSelectedLayer("back"), "Moved to back"));
}

function wireEdgeInspector({ store, commit, edge }) {
  bindInput("#edgeLabel", (value) => commit(() => store.updateSelectedEdge({ data: { ...edge.data, label: value } }), "Edge updated"));
  wireColorControl("edgeStroke", edge.data?.strokeColor || edge.style?.strokeColor || "#44546a", (color) => {
    commit(() => store.updateSelectedEdge({ style: { ...edge.style, strokeColor: color }, data: { ...edge.data, strokeColor: color } }), "Edge updated");
  });
}

function bindInput(selector, onValue) {
  const element = document.querySelector(selector);
  if (!element) return;
  element.addEventListener("change", () => onValue(element.value));
  element.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && element.tagName !== "TEXTAREA") element.blur();
  });
}

function colorControlHtml({ id, label, value, presets }) {
  return `
    <div class="control color-control">
      <label for="${id}Value">${escapeHtml(label)}</label>
      <div class="swatches" id="${id}Swatches">
        ${presets.map((color) => `<button class="swatch" type="button" data-color="${escapeAttr(color)}" style="background:${escapeAttr(color)}" title="${escapeAttr(color)}"></button>`).join("")}
      </div>
      <div class="color-editor">
        <input id="${id}Picker" type="color" value="${escapeAttr(colorPickerValue(value))}" />
        <input id="${id}Value" spellcheck="false" value="${escapeAttr(value)}" placeholder="#2463a6, rgb(), hsl(), var(--token)" />
        <button id="${id}Apply" type="button">Apply</button>
      </div>
    </div>
  `;
}

function wireColorControl(id, fallback, onColor) {
  const swatches = document.querySelector(`#${id}Swatches`);
  const picker = document.querySelector(`#${id}Picker`);
  const input = document.querySelector(`#${id}Value`);
  const apply = document.querySelector(`#${id}Apply`);
  const commitColor = (value) => {
    const color = normalizeColor(value, fallback);
    if (input) input.value = color;
    if (picker && /^#[0-9a-f]{6}$/i.test(color)) picker.value = color;
    onColor(color);
  };
  swatches?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-color]");
    if (button) commitColor(button.dataset.color);
  });
  picker?.addEventListener("change", () => commitColor(picker.value));
  input?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") commitColor(input.value);
  });
  input?.addEventListener("change", () => commitColor(input.value));
  apply?.addEventListener("click", () => commitColor(input?.value));
}

function colorPickerValue(value) {
  const color = String(value || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(color)) return color;
  const shortHex = color.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (shortHex) return `#${shortHex[1]}${shortHex[1]}${shortHex[2]}${shortHex[2]}${shortHex[3]}${shortHex[3]}`;
  const longHex = color.match(/^(#[0-9a-f]{6})[0-9a-f]{2}$/i);
  return longHex ? longHex[1] : "#ffffff";
}

function valueFrom(selector) {
  return document.querySelector(selector)?.value?.trim() || "";
}
