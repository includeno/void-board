import { NODE_TYPES, normalizeSnapshot, labelForNode } from "../format/core";
import { sampleSnapshot } from "../data/sample";
import { createCustomBlock, resolveBlock } from "../blocks/registry";

export function createStore() {
  const state = {
    snapshot: normalizeSnapshot(sampleSnapshot),
    selectedNodeId: "gateway",
    selectedEdgeId: "",
    mode: "select",
    viewMode: "design",
    themeMode: "night",
    connectSourceId: "",
    zoom: 1,
    pan: { x: 0, y: 0 },
    showGrid: true,
    snap: true,
    showMiniMap: true,
    sidebarTab: "blocks",
    inspectorTab: "inspect",
    history: [],
    future: [],
  };

  return {
    state,
    selectedNode: () => state.snapshot.nodes.find((node) => node.id === state.selectedNodeId),
    selectedEdge: () => state.snapshot.edges.find((edge) => edge.id === state.selectedEdgeId),
    summarize: () => ({
      nodes: state.snapshot.nodes.length,
      edges: state.snapshot.edges.length,
      groups: state.snapshot.groups.length,
    }),
    commit(mutator) {
      pushHistory(state);
      mutator(state);
      state.future = [];
      state.snapshot = normalizeSnapshot(state.snapshot);
    },
    pushHistory: () => pushHistory(state),
    restore: (saved) => restoreState(state, saved),
    snapshotState: () => snapshotState(state),
    undo() {
      if (!state.history.length) return false;
      state.future.push(snapshotState(state));
      restoreState(state, state.history.pop());
      return true;
    },
    redo() {
      if (!state.future.length) return false;
      state.history.push(snapshotState(state));
      restoreState(state, state.future.pop());
      return true;
    },
    resetSample() {
      state.snapshot = normalizeSnapshot(sampleSnapshot);
      state.selectedNodeId = "gateway";
      state.selectedEdgeId = "";
      state.connectSourceId = "";
    },
    clearCanvas() {
      state.snapshot = normalizeSnapshot({ version: "1", nodes: [], edges: [], groups: [], customBlocks: [], settings: {} });
      state.selectedNodeId = "";
      state.selectedEdgeId = "";
      state.connectSourceId = "";
      state.zoom = 1;
      state.pan = { x: 0, y: 0 };
    },
    importSnapshot(snapshot) {
      state.snapshot = normalizeSnapshot(snapshot);
      state.selectedNodeId = state.snapshot.nodes[0]?.id || "";
      state.selectedEdgeId = "";
      state.connectSourceId = "";
    },
    clearSelection() {
      state.selectedNodeId = "";
      state.selectedEdgeId = "";
      state.connectSourceId = "";
    },
    setMode(mode) {
      state.mode = mode;
      state.connectSourceId = "";
    },
    setViewMode(mode) {
      state.viewMode = mode === "preview" ? "preview" : "design";
      if (state.viewMode === "preview") {
        state.mode = "select";
        state.selectedNodeId = "";
        state.selectedEdgeId = "";
        state.connectSourceId = "";
      }
    },
    setSidebarTab(tab) {
      state.sidebarTab = tab;
    },
    toggleThemeMode() {
      state.themeMode = state.themeMode === "night" ? "day" : "night";
    },
    setInspectorTab(tab) {
      state.inspectorTab = tab;
    },
    setPan(pan) {
      state.pan = { x: pan.x, y: pan.y };
    },
    setShowGrid(value) {
      state.showGrid = value;
    },
    setSnap(value) {
      state.snap = value;
    },
    setShowMiniMap(value) {
      state.showMiniMap = value;
    },
    selectNode(id) {
      state.selectedNodeId = id;
      state.selectedEdgeId = "";
    },
    selectEdge(id) {
      state.selectedEdgeId = id;
      state.selectedNodeId = "";
    },
    startNodeMove(id) {
      const node = state.snapshot.nodes.find((item) => item.id === id);
      if (!node) return null;
      pushHistory(state);
      state.selectedNodeId = id;
      state.selectedEdgeId = "";
      return node;
    },
    moveNode(id, position) {
      const node = state.snapshot.nodes.find((item) => item.id === id);
      if (node) node.position = position;
    },
    addPaletteItem(payload) {
      const index = state.snapshot.nodes.length;
      const block = payload.blockId ? resolveBlock(state.snapshot, payload.blockId) : null;
      const node = createNodeFromPayload(state, payload, {
        x: 96 + (index % 4) * 220,
        y: 96 + Math.floor(index / 4) * 150,
        label: block?.label || payload.label || payload.kind,
      });
      state.snapshot.nodes.push(node);
      state.selectedNodeId = node.id;
      state.selectedEdgeId = "";
    },
    addCustomBlock(input) {
      const block = createCustomBlock(state.snapshot, input);
      state.snapshot.customBlocks = [...(state.snapshot.customBlocks || []), block];
      return block;
    },
    updateSelectedNode(patch) {
      const node = state.snapshot.nodes.find((item) => item.id === state.selectedNodeId);
      if (!node) return;
      Object.assign(node, patch);
      if (patch.style) node.style = patch.style;
      if (patch.data) node.data = patch.data;
    },
    updateSelectedEdge(patch) {
      const edge = state.snapshot.edges.find((item) => item.id === state.selectedEdgeId);
      if (!edge) return;
      Object.assign(edge, patch);
      if (patch.style) edge.style = patch.style;
      if (patch.data) edge.data = patch.data;
    },
    applyBlockToSelected(blockId) {
      const node = state.snapshot.nodes.find((item) => item.id === state.selectedNodeId);
      if (!node) return;
      const block = resolveBlock(state.snapshot, blockId);
      applyBlockToNode(state, node, block);
    },
    createAndApplyBlockToSelected(input) {
      const node = state.snapshot.nodes.find((item) => item.id === state.selectedNodeId);
      if (!node) return null;
      const block = createCustomBlock(state.snapshot, input);
      state.snapshot.customBlocks = [...(state.snapshot.customBlocks || []), block];
      applyBlockToNode(state, node, block);
      return block;
    },
    moveSelectedLayer(direction) {
      const index = state.snapshot.nodes.findIndex((node) => node.id === state.selectedNodeId);
      if (index < 0) return;
      const [node] = state.snapshot.nodes.splice(index, 1);
      if (direction === "front") state.snapshot.nodes.push(node);
      else state.snapshot.nodes.unshift(node);
    },
    duplicateSelected() {
      const node = state.snapshot.nodes.find((item) => item.id === state.selectedNodeId);
      if (!node) return;
      const copy = structuredClone(node);
      copy.id = uniqueId(state, `${node.id}-copy`);
      copy.position = { x: node.position.x + 32, y: node.position.y + 32 };
      copy.data = { ...copy.data, label: `${labelForNode(node)} copy` };
      state.snapshot.nodes.push(copy);
      state.selectedNodeId = copy.id;
      state.selectedEdgeId = "";
    },
    deleteSelected() {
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
    },
    beginConnect(id) {
      state.connectSourceId = id;
      state.selectedNodeId = id;
      state.selectedEdgeId = "";
    },
    finishConnect(targetId) {
      if (!state.connectSourceId || state.connectSourceId === targetId) return false;
      const source = state.connectSourceId;
      const edgeId = uniqueId(state, "edge");
      state.snapshot.edges.push({ id: edgeId, source, target: targetId, type: "labeled", data: { label: "flow" }, style: {} });
      state.selectedEdgeId = edgeId;
      state.selectedNodeId = "";
      state.connectSourceId = "";
      return true;
    },
  };
}

function applyBlockToNode(state, node, block) {
  const oldBlock = resolveBlock(state.snapshot, node.data?.blockId);
  const currentLabel = labelForNode(node);
  const shouldAdoptLabel = !currentLabel || currentLabel === oldBlock.label || currentLabel === node.data?.blockId;
  if (!node.type || NODE_TYPES.has(node.type)) node.type = "infra";
  node.data = {
    ...node.data,
    blockId: block.id,
    label: shouldAdoptLabel ? block.label : currentLabel,
    fillColor: block.fill,
    strokeColor: block.accent,
  };
  node.style = {
    ...node.style,
    backgroundColor: block.fill,
    borderColor: block.accent,
  };
}

function createNodeFromPayload(state, payload, defaults) {
  const id = uniqueId(state, payload.blockId || payload.kind || "node");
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

function pushHistory(state) {
  state.history.push(snapshotState(state));
  if (state.history.length > 80) state.history.shift();
}

function snapshotState(state) {
  return {
    snapshot: structuredClone(state.snapshot),
    selectedNodeId: state.selectedNodeId,
    selectedEdgeId: state.selectedEdgeId,
    viewMode: state.viewMode,
    zoom: state.zoom,
    pan: { ...state.pan },
  };
}

function restoreState(state, saved) {
  state.snapshot = normalizeSnapshot(saved.snapshot);
  state.selectedNodeId = saved.selectedNodeId;
  state.selectedEdgeId = saved.selectedEdgeId;
  state.viewMode = saved.viewMode || state.viewMode || "design";
  state.zoom = saved.zoom || state.zoom || 1;
  state.pan = saved.pan || state.pan || { x: 0, y: 0 };
  state.connectSourceId = "";
}

function uniqueId(state, prefix) {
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
