import { normalizeSnapshot, validateSnapshot, labelForNode } from "../../src/core.js";
import { drawioToNetviz, netvizToDrawio } from "../../src/drawio.js";
import { inspectPen } from "../../src/pen-inspect.js";
import {
  FILL_PRESETS,
  NODE_TYPE_DEFS,
  SHAPE_BLOCKS,
  STROKE_PRESETS,
  blocksForSnapshot,
  createCustomBlock,
  customBlocksForSnapshot,
  resolveBlock,
} from "../../src/registry.js";
import { sampleSnapshot } from "../../src/sample.js";

const GRID_SIZE = 24;

const dom = {
  blocksPane: document.querySelector("#blocksPane"),
  layersPane: document.querySelector("#layersPane"),
  optionsPane: document.querySelector("#optionsPane"),
  inspectPane: document.querySelector("#inspectPane"),
  jsonPane: document.querySelector("#jsonPane"),
  reportPane: document.querySelector("#reportPane"),
  snapshotInput: document.querySelector("#snapshotInput"),
  reportOutput: document.querySelector("#reportOutput"),
  canvasViewport: document.querySelector("#canvasViewport"),
  canvasStage: document.querySelector("#canvasStage"),
  nodeLayer: document.querySelector("#nodeLayer"),
  edgeLayer: document.querySelector("#edgeLayer"),
  miniMap: document.querySelector("#miniMap"),
  statusLine: document.querySelector("#statusLine"),
  zoomSlider: document.querySelector("#zoomSlider"),
  gridToggle: document.querySelector("#gridToggle"),
  snapToggle: document.querySelector("#snapToggle"),
  miniMapToggle: document.querySelector("#miniMapToggle"),
};

const state = {
  snapshot: normalizeSnapshot(sampleSnapshot),
  selectedNodeId: "gateway",
  selectedEdgeId: "",
  mode: "select",
  connectSourceId: "",
  zoom: 1,
  showGrid: true,
  snap: true,
  showMiniMap: true,
  sidebarTab: "blocks",
  inspectorTab: "inspect",
  history: [],
  future: [],
};

wireEvents();
renderAll();
fitCanvas();
writeReport({ status: "ok", message: "Ready", summary: summarizeSnapshot() });

function wireEvents() {
  document.querySelector("#loadSample").addEventListener("click", () => commit(() => {
    state.snapshot = normalizeSnapshot(sampleSnapshot);
    state.selectedNodeId = "gateway";
    state.selectedEdgeId = "";
  }, "Sample loaded"));
  document.querySelector("#clearBtn").addEventListener("click", () => commit(() => {
    state.snapshot = normalizeSnapshot({ version: "1", nodes: [], edges: [], groups: [], customBlocks: [], settings: {} });
    state.selectedNodeId = "";
    state.selectedEdgeId = "";
  }, "Canvas cleared"));
  document.querySelector("#validateBtn").addEventListener("click", validateCurrent);
  document.querySelector("#downloadJsonBtn").addEventListener("click", downloadJson);
  document.querySelector("#exportDrawioBtn").addEventListener("click", exportDrawio);
  document.querySelector("#applyJsonBtn").addEventListener("click", applyJson);
  document.querySelector("#jsonFile").addEventListener("change", openJson);
  document.querySelector("#drawioFile").addEventListener("change", importDrawio);
  document.querySelector("#penFile").addEventListener("change", inspectPenFile);
  document.querySelector("#undoBtn").addEventListener("click", undo);
  document.querySelector("#redoBtn").addEventListener("click", redo);
  document.querySelector("#duplicateBtn").addEventListener("click", duplicateSelected);
  document.querySelector("#deleteBtn").addEventListener("click", deleteSelected);
  document.querySelector("#fitBtn").addEventListener("click", fitCanvas);
  document.querySelector("#selectModeBtn").addEventListener("click", () => setMode("select"));
  document.querySelector("#connectModeBtn").addEventListener("click", () => setMode("connect"));

  for (const tab of ["blocks", "layers", "options"]) {
    document.querySelector(`#${tab}Tab`).addEventListener("click", () => setSidebarTab(tab));
  }
  for (const tab of ["inspect", "json", "report"]) {
    document.querySelector(`#${tab}Tab`).addEventListener("click", () => setInspectorTab(tab));
  }

  dom.zoomSlider.addEventListener("input", () => {
    state.zoom = Number(dom.zoomSlider.value) / 100;
    renderCanvasOnly();
  });
  dom.gridToggle.addEventListener("change", () => {
    state.showGrid = dom.gridToggle.checked;
    renderCanvasOnly();
  });
  dom.snapToggle.addEventListener("change", () => {
    state.snap = dom.snapToggle.checked;
    updateStatus("Snap " + (state.snap ? "enabled" : "disabled"));
  });
  dom.miniMapToggle.addEventListener("change", () => {
    state.showMiniMap = dom.miniMapToggle.checked;
    renderCanvasOnly();
  });

  dom.canvasViewport.addEventListener("pointerdown", (event) => {
    if (event.target === dom.canvasViewport || event.target === dom.canvasStage || event.target === dom.nodeLayer) {
      state.selectedNodeId = "";
      state.selectedEdgeId = "";
      state.connectSourceId = "";
      renderAll();
    }
  });

  window.addEventListener("keydown", (event) => {
    const target = event.target;
    if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.key.toLowerCase() === "z" && !event.shiftKey) {
      event.preventDefault();
      undo();
    } else if ((mod && event.key.toLowerCase() === "y") || (mod && event.shiftKey && event.key.toLowerCase() === "z")) {
      event.preventDefault();
      redo();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      deleteSelected();
    } else if (event.key === "Escape") {
      state.mode = "select";
      state.connectSourceId = "";
      renderAll();
    }
  });
}

function renderAll() {
  renderPalette();
  renderLayers();
  renderInspector();
  renderJson();
  renderCanvasOnly();
  updateToolbar();
}

function renderCanvasOnly() {
  document.documentElement.style.setProperty("--zoom", String(state.zoom));
  dom.canvasViewport.classList.toggle("no-grid", !state.showGrid);
  dom.miniMap.classList.toggle("is-hidden", !state.showMiniMap);
  renderEdges();
  renderNodes();
  renderMiniMap();
  updateToolbar();
}

function renderPalette() {
  const allBlocks = blocksForSnapshot(state.snapshot);
  const coreBlocks = allBlocks.filter((block) => block.builtin);
  const customBlocks = customBlocksForSnapshot(state.snapshot);
  dom.blocksPane.innerHTML = `
    <div class="palette-section">
      <div class="section-label">Core</div>
      <div class="chip-list">
        ${coreBlocks.map((block) => chipHtml({ kind: "infra", blockId: block.id, label: block.label, subtitle: block.subtitle })).join("")}
      </div>
      ${customBlocks.length > 0 ? `
        <div class="section-label">Custom</div>
        <div class="chip-list">
          ${customBlocks.map((block) => chipHtml({ kind: "infra", blockId: block.id, label: block.label, subtitle: block.subtitle })).join("")}
        </div>
      ` : ""}
      <div class="section-label">Shapes</div>
      <div class="chip-list">
        ${SHAPE_BLOCKS.map((item) => chipHtml({ kind: item.type, shape: item.shape, label: item.label, subtitle: item.subtitle })).join("")}
      </div>
      <details class="custom-block-panel">
        <summary>New custom block</summary>
        <div class="custom-block-grid">
          <input id="customBlockLabel" placeholder="Label, e.g. Redis Cache" />
          <input id="customBlockSubtitle" placeholder="Subtitle, e.g. In-memory cache" />
          <div class="inline-colors">
            <label>Fill <input id="customBlockFill" type="color" value="#f8fafc" /></label>
            <label>Stroke <input id="customBlockAccent" type="color" value="#475569" /></label>
          </div>
          <button id="addCustomBlockBtn" type="button">Add Block</button>
        </div>
      </details>
    </div>
  `;
  dom.blocksPane.querySelectorAll(".block-chip").forEach((button) => {
    button.addEventListener("click", () => addPaletteItem(JSON.parse(button.dataset.payload)));
  });
  dom.blocksPane.querySelector("#addCustomBlockBtn")?.addEventListener("click", addCustomBlockFromPalette);
}

function chipHtml(payload) {
  return `
    <button class="block-chip" type="button" data-payload="${escapeAttr(JSON.stringify(payload))}">
      <span class="chip-icon">${iconSvg(payload.blockId || payload.kind)}</span>
      <span>
        <span class="chip-title">${escapeHtml(payload.label)}</span>
        <span class="chip-subtitle">${escapeHtml(payload.subtitle || "")}</span>
      </span>
    </button>
  `;
}

function renderLayers() {
  const rows = [...state.snapshot.nodes].reverse().map((node) => `
    <button class="layer-row ${node.id === state.selectedNodeId ? "is-selected" : ""}" type="button" data-node-id="${escapeAttr(node.id)}">
      <span class="chip-icon">${iconSvg(node.data?.blockId || node.type)}</span>
      <span>
        <span class="layer-title">${escapeHtml(labelForNode(node))}</span>
        <span class="layer-subtitle">${escapeHtml(node.type)} · ${Math.round(node.position.x)}, ${Math.round(node.position.y)}</span>
      </span>
    </button>
  `).join("");
  dom.layersPane.innerHTML = rows ? `<div class="palette-section"><div class="chip-list">${rows}</div></div>` : `<div class="empty-state">No layers</div>`;
  dom.layersPane.querySelectorAll("[data-node-id]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedNodeId = button.dataset.nodeId;
      state.selectedEdgeId = "";
      setInspectorTab("inspect");
      renderAll();
    });
  });
}

function renderInspector() {
  const node = selectedNode();
  const edge = selectedEdge();
  if (node) {
    dom.inspectPane.innerHTML = nodeInspectorHtml(node);
    wireNodeInspector(node);
  } else if (edge) {
    dom.inspectPane.innerHTML = edgeInspectorHtml(edge);
    wireEdgeInspector(edge);
  } else {
    dom.inspectPane.innerHTML = `<div class="empty-state">Select a node or edge</div>`;
  }
}

function nodeInspectorHtml(node) {
  const data = node.data || {};
  const activeBlock = resolveBlock(state.snapshot, data.blockId);
  const blockCards = blocksForSnapshot(state.snapshot).map((block) => `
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
        <div class="control">
          <label for="nodeX">X</label>
          <input id="nodeX" type="number" value="${Math.round(node.position.x)}" />
        </div>
        <div class="control">
          <label for="nodeY">Y</label>
          <input id="nodeY" type="number" value="${Math.round(node.position.y)}" />
        </div>
        <div class="control">
          <label for="nodeW">Width</label>
          <input id="nodeW" type="number" min="48" value="${Math.round(node.width)}" />
        </div>
        <div class="control">
          <label for="nodeH">Height</label>
          <input id="nodeH" type="number" min="32" value="${Math.round(node.height)}" />
        </div>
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
      <div class="control">
        <label for="edgeLabel">Label</label>
        <input id="edgeLabel" value="${escapeAttr(edge.data?.label || "")}" />
      </div>
      <div class="control-grid">
        <div class="control">
          <label>Source</label>
          <input value="${escapeAttr(edge.source)}" disabled />
        </div>
        <div class="control">
          <label>Target</label>
          <input value="${escapeAttr(edge.target)}" disabled />
        </div>
      </div>
      <div class="control">
        <label>Stroke</label>
        <div class="swatches" id="edgeStrokeSwatches">${STROKE_PRESETS.map((color) => `<button class="swatch" type="button" data-stroke="${color}" style="background:${color}" title="${color}"></button>`).join("")}</div>
      </div>
    </div>
  `;
}

function wireNodeInspector(node) {
  bindInput("#nodeLabel", (value) => updateSelectedNode({ data: { ...node.data, label: value } }));
  document.querySelector("#nodeTypeGroup")?.addEventListener("click", (event) => {
    const type = event.target?.dataset?.nodeType;
    if (type) updateSelectedNode({ type });
  });
  document.querySelector("#blockPicker")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-block-id]");
    if (!button) return;
    applyBlockToSelected(button.dataset.blockId);
  });
  document.querySelector("#blockSearch")?.addEventListener("input", (event) => {
    const query = event.target.value.trim().toLowerCase();
    document.querySelectorAll("#blockPicker [data-block-id]").forEach((button) => {
      button.hidden = query && !button.textContent.toLowerCase().includes(query);
    });
  });
  bindInput("#nodeX", (value) => updateSelectedNode({ position: { ...node.position, x: numberFrom(value, node.position.x) } }));
  bindInput("#nodeY", (value) => updateSelectedNode({ position: { ...node.position, y: numberFrom(value, node.position.y) } }));
  bindInput("#nodeW", (value) => updateSelectedNode({ width: numberFrom(value, node.width), style: { ...node.style, width: numberFrom(value, node.width) } }));
  bindInput("#nodeH", (value) => updateSelectedNode({ height: numberFrom(value, node.height), style: { ...node.style, height: numberFrom(value, node.height) } }));
  document.querySelector("#fillSwatches").addEventListener("click", (event) => {
    const color = event.target?.dataset?.fill;
    if (color) updateSelectedNode({ style: { ...node.style, backgroundColor: color }, data: { ...node.data, fillColor: color } });
  });
  document.querySelector("#strokeSwatches").addEventListener("click", (event) => {
    const color = event.target?.dataset?.stroke;
    if (color) updateSelectedNode({ style: { ...node.style, borderColor: color }, data: { ...node.data, strokeColor: color } });
  });
  document.querySelector("#frontBtn").addEventListener("click", () => moveSelectedLayer("front"));
  document.querySelector("#backBtn").addEventListener("click", () => moveSelectedLayer("back"));
}

function wireEdgeInspector(edge) {
  bindInput("#edgeLabel", (value) => updateSelectedEdge({ data: { ...edge.data, label: value } }));
  document.querySelector("#edgeStrokeSwatches").addEventListener("click", (event) => {
    const color = event.target?.dataset?.stroke;
    if (color) updateSelectedEdge({ style: { ...edge.style, strokeColor: color }, data: { ...edge.data, strokeColor: color } });
  });
}

function bindInput(selector, onValue) {
  const element = document.querySelector(selector);
  element.addEventListener("change", () => onValue(element.value));
  element.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && element.tagName !== "TEXTAREA") element.blur();
  });
}

function renderJson() {
  dom.snapshotInput.value = `${JSON.stringify(state.snapshot, null, 2)}\n`;
}

function renderNodes() {
  dom.nodeLayer.innerHTML = state.snapshot.nodes.map((node) => {
    const data = node.data || {};
    const selected = node.id === state.selectedNodeId ? "is-selected" : "";
    const connectSource = node.id === state.connectSourceId ? "is-connect-source" : "";
    const fill = nodeFill(node);
    const stroke = nodeStroke(node);
    const color = node.type === "code" ? "#f8fafc" : "#172033";
    return `
      <div class="diagram-node type-${node.type} ${selected} ${connectSource}" data-node-id="${escapeAttr(node.id)}" data-shape="${escapeAttr(data.shape || "")}" style="left:${node.position.x}px;top:${node.position.y}px;width:${node.width}px;height:${node.height}px;background:${fill};border-color:${stroke};color:${color}">
        ${node.type === "text" ? "" : `<span class="node-icon">${iconSvg(data.blockId || node.type)}</span>`}
        <span>
          <span class="node-title">${escapeHtml(labelForNode(node))}</span>
          ${node.type === "text" ? "" : `<span class="node-subtitle">${escapeHtml(subtitleFor(node))}</span>`}
        </span>
      </div>
    `;
  }).join("");

  dom.nodeLayer.querySelectorAll("[data-node-id]").forEach((element) => {
    element.addEventListener("pointerdown", (event) => startNodePointer(event, element.dataset.nodeId));
    element.addEventListener("click", (event) => {
      event.stopPropagation();
      handleNodeClick(element.dataset.nodeId);
    });
  });
}

function renderEdges() {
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
      state.selectedEdgeId = element.dataset.edgeId;
      state.selectedNodeId = "";
      setInspectorTab("inspect");
      renderAll();
    });
  });
}

function renderMiniMap() {
  const nodes = state.snapshot.nodes;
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
    <span class="mini-node" style="left:${10 + (node.position.x - bounds.minX) * scale}px;top:${10 + (node.position.y - bounds.minY) * scale}px;width:${Math.max(3, node.width * scale)}px;height:${Math.max(3, node.height * scale)}px;background:${nodeStroke(node)}"></span>
  `).join("");
}

function startNodePointer(event, id) {
  if (state.mode === "connect") return;
  event.preventDefault();
  event.stopPropagation();
  const node = state.snapshot.nodes.find((item) => item.id === id);
  if (!node) return;
  pushHistory();
  state.selectedNodeId = id;
  state.selectedEdgeId = "";
  const start = { x: event.clientX, y: event.clientY, nodeX: node.position.x, nodeY: node.position.y };
  const onMove = (moveEvent) => {
    const dx = (moveEvent.clientX - start.x) / state.zoom;
    const dy = (moveEvent.clientY - start.y) / state.zoom;
    let x = start.nodeX + dx;
    let y = start.nodeY + dy;
    if (state.snap) {
      x = Math.round(x / GRID_SIZE) * GRID_SIZE;
      y = Math.round(y / GRID_SIZE) * GRID_SIZE;
    }
    node.position = { x, y };
    renderCanvasOnly();
    renderInspector();
    renderJson();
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

function handleNodeClick(id) {
  if (state.mode === "connect") {
    if (!state.connectSourceId) {
      state.connectSourceId = id;
      state.selectedNodeId = id;
      state.selectedEdgeId = "";
      updateStatus("Choose target node");
      renderAll();
      return;
    }
    if (state.connectSourceId !== id) {
      const source = state.connectSourceId;
      commit(() => {
        const edgeId = uniqueId("edge");
        state.snapshot.edges.push({ id: edgeId, source, target: id, type: "labeled", data: { label: "flow" }, style: {} });
        state.selectedEdgeId = edgeId;
        state.selectedNodeId = "";
        state.connectSourceId = "";
      }, "Edge created");
    }
    return;
  }
  state.selectedNodeId = id;
  state.selectedEdgeId = "";
  setInspectorTab("inspect");
  renderAll();
}

function addPaletteItem(payload) {
  commit(() => {
    const index = state.snapshot.nodes.length;
    const block = payload.blockId ? resolveBlock(state.snapshot, payload.blockId) : null;
    const node = createNodeFromPayload(payload, {
      x: 96 + (index % 4) * 220,
      y: 96 + Math.floor(index / 4) * 150,
      label: block?.label || payload.label || payload.kind,
    });
    state.snapshot.nodes.push(node);
    state.selectedNodeId = node.id;
    state.selectedEdgeId = "";
  }, "Node added");
}

function addCustomBlockFromPalette() {
  const labelInput = dom.blocksPane.querySelector("#customBlockLabel");
  const subtitleInput = dom.blocksPane.querySelector("#customBlockSubtitle");
  const fillInput = dom.blocksPane.querySelector("#customBlockFill");
  const accentInput = dom.blocksPane.querySelector("#customBlockAccent");
  commit(() => {
    const block = createCustomBlock(state.snapshot, {
      label: labelInput?.value,
      subtitle: subtitleInput?.value,
      fill: fillInput?.value,
      accent: accentInput?.value,
    });
    state.snapshot.customBlocks = [...(state.snapshot.customBlocks || []), block];
  }, "Custom block added");
  setSidebarTab("blocks");
}

function createNodeFromPayload(payload, defaults) {
  const id = uniqueId(payload.blockId || payload.kind || "node");
  const block = payload.blockId ? resolveBlock(state.snapshot, payload.blockId) : null;
  const type = payload.kind === "infra" ? "infra" : payload.kind;
  const width = type === "text" ? 210 : type === "code" ? 230 : 170;
  const height = type === "text" ? 56 : type === "code" ? 120 : 78;
  return {
    id,
    type,
    position: { x: defaults.x, y: defaults.y },
    width,
    height,
    data: {
      label: defaults.label,
      blockId: payload.blockId,
      shape: payload.shape,
      fillColor: block?.fill,
      strokeColor: block?.accent,
      code: type === "code" ? "service:\n  image: app:latest" : undefined,
    },
    style: { width, height, backgroundColor: block?.fill, borderColor: block?.accent },
  };
}

function updateSelectedNode(patch) {
  commit(() => {
    const node = selectedNode();
    if (!node) return;
    Object.assign(node, patch);
    if (patch.style) node.style = patch.style;
    if (patch.data) node.data = patch.data;
  }, "Node updated", { skipRender: true });
  renderAll();
}

function applyBlockToSelected(blockId) {
  const node = selectedNode();
  if (!node) return;
  const block = resolveBlock(state.snapshot, blockId);
  const oldBlock = resolveBlock(state.snapshot, node.data?.blockId);
  const currentLabel = labelForNode(node);
  const shouldAdoptLabel = !currentLabel || currentLabel === oldBlock.label || currentLabel === node.data?.blockId;
  updateSelectedNode({
    type: "infra",
    data: {
      ...node.data,
      blockId: block.id,
      label: shouldAdoptLabel ? block.label : currentLabel,
      fillColor: block.fill,
      strokeColor: block.accent,
    },
    style: {
      ...node.style,
      backgroundColor: block.fill,
      borderColor: block.accent,
    },
  });
}

function updateSelectedEdge(patch) {
  commit(() => {
    const edge = selectedEdge();
    if (!edge) return;
    Object.assign(edge, patch);
    if (patch.style) edge.style = patch.style;
    if (patch.data) edge.data = patch.data;
  }, "Edge updated", { skipRender: true });
  renderAll();
}

function moveSelectedLayer(direction) {
  commit(() => {
    const index = state.snapshot.nodes.findIndex((node) => node.id === state.selectedNodeId);
    if (index < 0) return;
    const [node] = state.snapshot.nodes.splice(index, 1);
    if (direction === "front") state.snapshot.nodes.push(node);
    else state.snapshot.nodes.unshift(node);
  }, direction === "front" ? "Moved to front" : "Moved to back");
}

function duplicateSelected() {
  const node = selectedNode();
  if (!node) return;
  commit(() => {
    const copy = structuredClone(node);
    copy.id = uniqueId(`${node.id}-copy`);
    copy.position = { x: node.position.x + 32, y: node.position.y + 32 };
    copy.data = { ...copy.data, label: `${labelForNode(node)} copy` };
    state.snapshot.nodes.push(copy);
    state.selectedNodeId = copy.id;
    state.selectedEdgeId = "";
  }, "Node duplicated");
}

function deleteSelected() {
  if (!state.selectedNodeId && !state.selectedEdgeId) return;
  commit(() => {
    if (state.selectedNodeId) {
      const id = state.selectedNodeId;
      state.snapshot.nodes = state.snapshot.nodes.filter((node) => node.id !== id);
      state.snapshot.edges = state.snapshot.edges.filter((edge) => edge.source !== id && edge.target !== id);
      state.selectedNodeId = "";
    }
    if (state.selectedEdgeId) {
      state.snapshot.edges = state.snapshot.edges.filter((edge) => edge.id !== state.selectedEdgeId);
      state.selectedEdgeId = "";
    }
  }, "Selection deleted");
}

function validateCurrent() {
  const result = validateSnapshot(state.snapshot);
  writeReport({ status: result.ok ? "ok" : "error", validation: result, summary: summarizeSnapshot() });
  setInspectorTab("report");
  updateStatus(result.ok ? "Snapshot is valid" : "Validation failed");
}

function exportDrawio() {
  try {
    const result = netvizToDrawio(state.snapshot, { pageName: "Netviz", preserveNetvizMetadata: true });
    download("netviz.drawio", result.xml, "application/xml");
    writeReport({ status: "ok", conversion: result.report });
    setInspectorTab("report");
    updateStatus("Exported draw.io XML");
  } catch (error) {
    writeReport({ status: "error", error: error.message, details: error.details });
    setInspectorTab("report");
  }
}

function downloadJson() {
  download("netviz.snapshot.json", `${JSON.stringify(state.snapshot, null, 2)}\n`, "application/json");
  updateStatus("Saved JSON snapshot");
}

async function openJson(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    commit(() => {
      state.snapshot = normalizeSnapshot(parsed);
      state.selectedNodeId = state.snapshot.nodes[0]?.id || "";
      state.selectedEdgeId = "";
    }, `Imported ${file.name}`);
  } catch (error) {
    writeReport({ status: "error", error: error.message });
    setInspectorTab("report");
  } finally {
    event.target.value = "";
  }
}

async function importDrawio(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const result = drawioToNetviz(await file.text(), { fileName: file.name });
    commit(() => {
      state.snapshot = result.snapshot;
      state.selectedNodeId = result.snapshot.nodes[0]?.id || "";
      state.selectedEdgeId = "";
    }, `Imported ${file.name}`);
    writeReport({ status: "ok", conversion: result.report });
    setInspectorTab("report");
  } catch (error) {
    writeReport({ status: "error", error: error.message });
    setInspectorTab("report");
  } finally {
    event.target.value = "";
  }
}

async function inspectPenFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    writeReport({ status: "ok", pen: inspectPen(await file.arrayBuffer(), file.name) });
    setInspectorTab("report");
    updateStatus("Inspected .pen file");
  } catch (error) {
    writeReport({ status: "error", error: error.message });
  } finally {
    event.target.value = "";
  }
}

function applyJson() {
  try {
    const parsed = JSON.parse(dom.snapshotInput.value);
    commit(() => {
      state.snapshot = normalizeSnapshot(parsed);
      state.selectedNodeId = state.snapshot.nodes[0]?.id || "";
      state.selectedEdgeId = "";
    }, "JSON applied");
  } catch (error) {
    writeReport({ status: "error", error: error.message });
    setInspectorTab("report");
  }
}

function setMode(mode) {
  state.mode = mode;
  state.connectSourceId = "";
  updateStatus(mode === "connect" ? "Choose source node" : "Select mode");
  renderAll();
}

function setSidebarTab(tab) {
  state.sidebarTab = tab;
  for (const name of ["blocks", "layers", "options"]) {
    document.querySelector(`#${name}Pane`).classList.toggle("is-active", name === tab);
    document.querySelector(`#${name}Tab`).classList.toggle("is-active", name === tab);
  }
}

function setInspectorTab(tab) {
  state.inspectorTab = tab;
  for (const name of ["inspect", "json", "report"]) {
    document.querySelector(`#${name}Pane`).classList.toggle("is-active", name === tab);
    document.querySelector(`#${name}Tab`).classList.toggle("is-active", name === tab);
  }
}

function fitCanvas() {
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

function undo() {
  if (!state.history.length) return;
  state.future.push(snapshotState());
  const previous = state.history.pop();
  restoreState(previous);
  updateStatus("Undo");
}

function redo() {
  if (!state.future.length) return;
  state.history.push(snapshotState());
  restoreState(state.future.pop());
  updateStatus("Redo");
}

function commit(mutator, message, options = {}) {
  pushHistory();
  mutator();
  state.future = [];
  state.snapshot = normalizeSnapshot(state.snapshot);
  if (!options.skipRender) renderAll();
  updateStatus(message);
}

function pushHistory() {
  state.history.push(snapshotState());
  if (state.history.length > 80) state.history.shift();
}

function snapshotState() {
  return {
    snapshot: structuredClone(state.snapshot),
    selectedNodeId: state.selectedNodeId,
    selectedEdgeId: state.selectedEdgeId,
  };
}

function restoreState(saved) {
  state.snapshot = normalizeSnapshot(saved.snapshot);
  state.selectedNodeId = saved.selectedNodeId;
  state.selectedEdgeId = saved.selectedEdgeId;
  state.connectSourceId = "";
  renderAll();
}

function updateToolbar() {
  document.querySelector("#undoBtn").disabled = state.history.length === 0;
  document.querySelector("#redoBtn").disabled = state.future.length === 0;
  document.querySelector("#duplicateBtn").disabled = !state.selectedNodeId;
  document.querySelector("#deleteBtn").disabled = !state.selectedNodeId && !state.selectedEdgeId;
  document.querySelector("#selectModeBtn").classList.toggle("is-active", state.mode === "select");
  document.querySelector("#connectModeBtn").classList.toggle("is-active", state.mode === "connect");
}

function selectedNode() {
  return state.snapshot.nodes.find((node) => node.id === state.selectedNodeId);
}

function selectedEdge() {
  return state.snapshot.edges.find((edge) => edge.id === state.selectedEdgeId);
}

function summarizeSnapshot() {
  return {
    nodes: state.snapshot.nodes.length,
    edges: state.snapshot.edges.length,
    groups: state.snapshot.groups.length,
  };
}

function updateStatus(message) {
  dom.statusLine.textContent = `${message} · ${state.snapshot.nodes.length} nodes · ${state.snapshot.edges.length} edges`;
}

function writeReport(value) {
  dom.reportOutput.textContent = `${JSON.stringify(value, null, 2)}\n`;
}

function download(fileName, contents, type) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function uniqueId(prefix) {
  const safe = String(prefix || "item").replace(/[^a-zA-Z0-9_-]/g, "-").toLowerCase();
  let index = 1;
  let id = `${safe}-${index}`;
  const used = new Set([...state.snapshot.nodes.map((node) => node.id), ...state.snapshot.edges.map((edge) => edge.id)]);
  while (used.has(id)) {
    index += 1;
    id = `${safe}-${index}`;
  }
  return id;
}

function subtitleFor(node) {
  if (node.type === "infra") {
    return resolveBlock(state.snapshot, node.data?.blockId)?.subtitle || node.data?.blockId || "Infrastructure";
  }
  if (node.type === "code") return "Snippet";
  if (node.type === "step") return "Workflow step";
  if (node.type === "tunnel") return "Network path";
  return node.type;
}

function nodeFill(node) {
  if (node.type === "code") return "#172033";
  if (node.type === "text") return "transparent";
  return node.data?.fillColor || node.style?.backgroundColor || resolveBlock(state.snapshot, node.data?.blockId)?.fill || "#e8f2ff";
}

function nodeStroke(node) {
  if (node.type === "text") return "transparent";
  return node.data?.strokeColor || node.style?.borderColor || resolveBlock(state.snapshot, node.data?.blockId)?.accent || "#2463a6";
}

function numberFrom(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("'", "&#39;");
}

function iconSvg(kind) {
  const stroke = "currentColor";
  const common = `fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`;
  if (kind === "database") return `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse ${common} cx="12" cy="5" rx="7" ry="3"/><path ${common} d="M5 5v10c0 1.7 3.1 3 7 3s7-1.3 7-3V5"/><path ${common} d="M5 10c0 1.7 3.1 3 7 3s7-1.3 7-3"/></svg>`;
  if (kind === "firewall") return `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${common} d="M4 5h16v14H4z"/><path ${common} d="M4 10h16M9 5v5m6 0v5M9 15v4"/></svg>`;
  if (kind === "proxy" || kind === "loadbalancer") return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle ${common} cx="6" cy="12" r="2.5"/><circle ${common} cx="18" cy="7" r="2.5"/><circle ${common} cx="18" cy="17" r="2.5"/><path ${common} d="M8.5 12h3.5l3.5-5M12 12l3.5 5"/></svg>`;
  if (kind === "container") return `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${common} d="M4 8l8-4 8 4-8 4-8-4z"/><path ${common} d="M4 8v8l8 4 8-4V8"/><path ${common} d="M12 12v8"/></svg>`;
  if (kind === "service-provider" || kind === "cloud") return `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${common} d="M7 18h10a4 4 0 0 0 .4-8 6 6 0 0 0-11.3 1.7A3.2 3.2 0 0 0 7 18z"/></svg>`;
  if (kind === "text") return `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${common} d="M5 6h14M12 6v12M9 18h6"/></svg>`;
  if (kind === "code") return `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${common} d="M8 9l-3 3 3 3M16 9l3 3-3 3M13 6l-2 12"/></svg>`;
  if (kind === "tunnel") return `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${common} d="M4 17V9a8 8 0 0 1 16 0v8"/><path ${common} d="M8 17V9a4 4 0 0 1 8 0v8"/></svg>`;
  if (kind === "step") return `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${common} d="M6 7h12M6 12h12M6 17h12"/><path ${common} d="M4 7h.01M4 12h.01M4 17h.01"/></svg>`;
  if (kind === "shape") return `<svg viewBox="0 0 24 24" aria-hidden="true"><rect ${common} x="5" y="5" width="14" height="14" rx="2"/></svg>`;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><rect ${common} x="5" y="6" width="14" height="12" rx="2"/><path ${common} d="M8 10h8M8 14h8"/></svg>`;
}
