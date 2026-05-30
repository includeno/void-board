import { setInspectorTab, setSidebarTab } from "../lib/dom";

export function wireToolbar({ dom, store, actions }) {
  document.querySelector("#loadSample").addEventListener("click", () => {
    actions.commit(() => store.resetSample(), "Sample loaded");
    requestAnimationFrame(actions.fitCanvas);
  });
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
  dom.themeToggleBtn.addEventListener("click", () => {
    store.toggleThemeMode();
    actions.updateStatus(store.state.themeMode === "day" ? "Day mode" : "Night mode");
    actions.renderCanvasOnly();
  });
  dom.settingsBtn.addEventListener("click", () => {
    store.setViewMode("design");
    store.setSidebarTab("options");
    actions.updateStatus("Settings");
    actions.renderAll();
    requestAnimationFrame(actions.fitCanvas);
  });
  document.querySelector("#designViewBtn").addEventListener("click", () => {
    store.setViewMode("design");
    actions.updateStatus("Design view");
    actions.renderAll();
    requestAnimationFrame(actions.fitCanvas);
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
    const rect = dom.canvasViewport.getBoundingClientRect();
    actions.zoomAt({ x: rect.width / 2, y: rect.height / 2 }, Number(dom.zoomSlider.value) / 100);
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
    if (event.button === 2) {
      startCanvasPan({ event, dom, store, actions });
      return;
    }
    if (store.state.viewMode === "preview" || event.button !== 0) return;
    if (event.target === dom.canvasViewport || event.target === dom.canvasStage || event.target === dom.nodeLayer) {
      store.clearSelection();
      actions.renderAll();
    }
  });
  dom.canvasViewport.addEventListener("contextmenu", (event) => event.preventDefault());
  dom.canvasViewport.addEventListener("wheel", (event) => {
    if (!event.metaKey && !event.ctrlKey) return;
    event.preventDefault();
    const rect = dom.canvasViewport.getBoundingClientRect();
    const factor = Math.exp(-event.deltaY * 0.001);
    actions.zoomAt({ x: event.clientX - rect.left, y: event.clientY - rect.top }, store.state.zoom * factor);
  }, { passive: false });

  window.addEventListener("keydown", (event) => {
    const target = event.target;
    if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
    const mod = event.metaKey || event.ctrlKey;
    if (store.state.viewMode === "preview" && (event.key === "Delete" || event.key === "Backspace" || (mod && ["z", "y"].includes(event.key.toLowerCase())))) {
      event.preventDefault();
      return;
    }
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

function startCanvasPan({ event, dom, store, actions }) {
  event.preventDefault();
  event.stopPropagation();
  try {
    dom.canvasViewport.setPointerCapture?.(event.pointerId);
  } catch {
    // Pointer capture is best-effort; window listeners keep panning usable.
  }
  const start = {
    x: event.clientX,
    y: event.clientY,
    panX: store.state.pan.x,
    panY: store.state.pan.y,
  };
  dom.canvasViewport.classList.add("is-panning");
  const onMove = (moveEvent) => {
    if ((moveEvent.buttons & 2) !== 2) {
      onUp();
      return;
    }
    store.setPan({
      x: start.panX + moveEvent.clientX - start.x,
      y: start.panY + moveEvent.clientY - start.y,
    });
    actions.renderCanvasOnly();
  };
  const onUp = () => {
    dom.canvasViewport.classList.remove("is-panning");
    try {
      dom.canvasViewport.releasePointerCapture?.(event.pointerId);
    } catch {
      // The pointer may already be released by the browser.
    }
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}
