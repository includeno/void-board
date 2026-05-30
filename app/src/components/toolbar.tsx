import { setInspectorTab, setSidebarTab } from "../lib/dom";

export function wireToolbar({ dom, store, actions }) {
  document.querySelector("#loadSample").addEventListener("click", () => actions.commit(() => store.resetSample(), "Sample loaded"));
  document.querySelector("#clearBtn").addEventListener("click", () => actions.commit(() => store.clearCanvas(), "Canvas cleared"));
  document.querySelector("#validateBtn").addEventListener("click", actions.validateCurrent);
  document.querySelector("#downloadJsonBtn").addEventListener("click", actions.downloadJson);
  document.querySelector("#exportDrawioBtn").addEventListener("click", actions.exportDrawio);
  document.querySelector("#applyJsonBtn").addEventListener("click", actions.applyJson);
  document.querySelector("#jsonFile").addEventListener("change", actions.openJson);
  document.querySelector("#drawioFile").addEventListener("change", actions.importDrawio);
  document.querySelector("#penFile").addEventListener("change", actions.inspectPenFile);
  document.querySelector("#undoBtn").addEventListener("click", actions.undo);
  document.querySelector("#redoBtn").addEventListener("click", actions.redo);
  document.querySelector("#duplicateBtn").addEventListener("click", () => actions.commit(() => store.duplicateSelected(), "Node duplicated"));
  document.querySelector("#deleteBtn").addEventListener("click", () => actions.commit(() => store.deleteSelected(), "Selection deleted"));
  document.querySelector("#fitBtn").addEventListener("click", actions.fitCanvas);
  document.querySelector("#designViewBtn").addEventListener("click", () => {
    store.setViewMode("design");
    actions.updateStatus("Design view");
    actions.renderAll();
  });
  document.querySelector("#previewViewBtn").addEventListener("click", () => {
    store.setViewMode("preview");
    actions.updateStatus("Preview view");
    actions.renderAll();
    requestAnimationFrame(actions.fitCanvas);
  });
  document.querySelector("#selectModeBtn").addEventListener("click", () => {
    store.setMode("select");
    actions.updateStatus("Select mode");
    actions.renderAll();
  });
  document.querySelector("#connectModeBtn").addEventListener("click", () => {
    store.setMode("connect");
    actions.updateStatus("Choose source node");
    actions.renderAll();
  });

  for (const tab of ["blocks", "layers", "options"]) {
    document.querySelector(`#${tab}Tab`).addEventListener("click", () => {
      store.setSidebarTab(tab);
      setSidebarTab(tab);
    });
  }
  for (const tab of ["inspect", "json", "report"]) {
    document.querySelector(`#${tab}Tab`).addEventListener("click", () => {
      store.setInspectorTab(tab);
      setInspectorTab(tab);
    });
  }

  dom.zoomSlider.addEventListener("input", () => {
    store.setZoom(Number(dom.zoomSlider.value) / 100);
    actions.renderCanvasOnly();
  });
  dom.gridToggle.addEventListener("change", () => {
    store.setShowGrid(dom.gridToggle.checked);
    actions.renderCanvasOnly();
  });
  dom.snapToggle.addEventListener("change", () => {
    store.setSnap(dom.snapToggle.checked);
    actions.updateStatus("Snap " + (store.state.snap ? "enabled" : "disabled"));
  });
  dom.miniMapToggle.addEventListener("change", () => {
    store.setShowMiniMap(dom.miniMapToggle.checked);
    actions.renderCanvasOnly();
  });

  dom.canvasViewport.addEventListener("pointerdown", (event) => {
    if (event.target === dom.canvasViewport || event.target === dom.canvasStage || event.target === dom.nodeLayer) {
      store.clearSelection();
      actions.renderAll();
    }
  });

  window.addEventListener("keydown", (event) => {
    const target = event.target;
    if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.key.toLowerCase() === "z" && !event.shiftKey) {
      event.preventDefault();
      actions.undo();
    } else if ((mod && event.key.toLowerCase() === "y") || (mod && event.shiftKey && event.key.toLowerCase() === "z")) {
      event.preventDefault();
      actions.redo();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      actions.commit(() => store.deleteSelected(), "Selection deleted");
    } else if (event.key === "Escape") {
      store.setMode("select");
      actions.renderAll();
    }
  });
}
