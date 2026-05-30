export function queryDom() {
  return {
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
    canvasTitle: document.querySelector("#canvasTitle"),
    themeToggleBtn: document.querySelector("#themeToggleBtn"),
    settingsBtn: document.querySelector("#settingsBtn"),
  };
}

export function setSidebarTab(tab) {
  for (const name of ["blocks", "layers", "options"]) {
    document.querySelector(`#${name}Pane`).classList.toggle("is-active", name === tab);
    document.querySelector(`#${name}Tab`).classList.toggle("is-active", name === tab);
  }
}

export function setInspectorTab(tab) {
  for (const name of ["inspect", "json", "report"]) {
    document.querySelector(`#${name}Pane`).classList.toggle("is-active", name === tab);
    document.querySelector(`#${name}Tab`).classList.toggle("is-active", name === tab);
  }
}

export function updateToolbarButtons(state) {
  const isPreview = state.viewMode === "preview";
  document.querySelector("#undoBtn").disabled = isPreview || state.history.length === 0;
  document.querySelector("#redoBtn").disabled = isPreview || state.future.length === 0;
  document.querySelector("#duplicateBtn").disabled = isPreview || !state.selectedNodeId;
  document.querySelector("#deleteBtn").disabled = isPreview || (!state.selectedNodeId && !state.selectedEdgeId);
  document.querySelector("#selectModeBtn").disabled = isPreview;
  document.querySelector("#connectModeBtn").disabled = isPreview;
  document.querySelector("#selectModeBtn").classList.toggle("is-active", state.mode === "select");
  document.querySelector("#connectModeBtn").classList.toggle("is-active", state.mode === "connect");
  document.querySelector("#designViewBtn").classList.toggle("is-active", state.viewMode === "design");
  document.querySelector("#previewViewBtn").classList.toggle("is-active", state.viewMode === "preview");
  document.querySelector("#designViewBtn").setAttribute("aria-selected", String(state.viewMode === "design"));
  document.querySelector("#previewViewBtn").setAttribute("aria-selected", String(state.viewMode === "preview"));
  document.body.classList.toggle("is-preview", state.viewMode === "preview");
  document.body.classList.toggle("is-day", state.themeMode === "day");
  const themeIcon = document.querySelector("#themeToggleBtn span");
  const themeLabel = state.themeMode === "day" ? "Switch to night mode" : "Switch to day mode";
  if (themeIcon) themeIcon.textContent = state.themeMode === "day" ? "☾" : "☼";
  document.querySelector("#themeToggleBtn").setAttribute("aria-label", themeLabel);
  document.querySelector("#themeToggleBtn").setAttribute("title", themeLabel);
  const title = document.querySelector("#canvasTitle");
  if (title) title.textContent = state.viewMode === "preview" ? "Preview" : "Design";
}

export function writeReport(dom, value) {
  dom.reportOutput.textContent = `${JSON.stringify(value, null, 2)}\n`;
}

export function updateStatus(dom, state, message) {
  dom.statusLine.textContent = `${message} · ${state.snapshot.nodes.length} nodes · ${state.snapshot.edges.length} edges`;
}
