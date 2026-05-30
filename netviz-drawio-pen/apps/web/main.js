import { validateSnapshot } from "../../src/core.js";
import { drawioToNetviz, netvizToDrawio } from "../../src/drawio.js";
import { inspectPen } from "../../src/pen-inspect.js";
import { renderCanvas, fitCanvas as fitCanvasView } from "./components/canvas.js";
import { renderInspector, renderJson } from "./components/inspector.js";
import { renderSidebar } from "./components/sidebar.js";
import { wireToolbar } from "./components/toolbar.js";
import { download } from "./lib/files.js";
import { queryDom, setInspectorTab, setSidebarTab, updateStatus as setStatusText, updateToolbarButtons, writeReport } from "./lib/dom.js";
import { createStore } from "./state/store.js";

const dom = queryDom();
const store = createStore();

const actions = {
  commit,
  renderAll,
  renderCanvasOnly,
  updateStatus,
  validateCurrent,
  downloadJson,
  exportDrawio,
  applyJson,
  openJson,
  importDrawio,
  inspectPenFile,
  undo,
  redo,
  fitCanvas,
};

wireToolbar({ dom, store, actions });
renderAll();
fitCanvas();
writeReport(dom, { status: "ok", message: "Ready", summary: store.summarize() });

function renderAll() {
  renderSidebar({ dom, store, commit, renderAll });
  renderInspector({ dom, store, commit });
  renderJson({ dom, store });
  renderCanvasOnly();
  setSidebarTab(store.state.sidebarTab);
  setInspectorTab(store.state.inspectorTab);
}

function renderCanvasOnly() {
  renderCanvas({ dom, store, commit, renderAll, renderDragFrame, updateStatus });
  updateToolbarButtons(store.state);
}

function renderDragFrame() {
  renderInspector({ dom, store, commit });
  renderJson({ dom, store });
  renderCanvasOnly();
}

function commit(mutator, message) {
  store.commit(mutator);
  renderAll();
  updateStatus(message);
}

function updateStatus(message) {
  setStatusText(dom, store.state, message);
}

function validateCurrent() {
  const result = validateSnapshot(store.state.snapshot);
  writeReport(dom, { status: result.ok ? "ok" : "error", validation: result, summary: store.summarize() });
  store.setInspectorTab("report");
  setInspectorTab("report");
  updateStatus(result.ok ? "Snapshot is valid" : "Validation failed");
}

function exportDrawio() {
  try {
    const result = netvizToDrawio(store.state.snapshot, { pageName: "Netviz", preserveNetvizMetadata: true });
    download("netviz.drawio", result.xml, "application/xml");
    writeReport(dom, { status: "ok", conversion: result.report });
    store.setInspectorTab("report");
    setInspectorTab("report");
    updateStatus("Exported draw.io XML");
  } catch (error) {
    writeReport(dom, { status: "error", error: error.message, details: error.details });
    store.setInspectorTab("report");
    setInspectorTab("report");
  }
}

function downloadJson() {
  download("netviz.snapshot.json", `${JSON.stringify(store.state.snapshot, null, 2)}\n`, "application/json");
  updateStatus("Saved JSON snapshot");
}

async function openJson(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    commit(() => store.importSnapshot(parsed), `Imported ${file.name}`);
  } catch (error) {
    writeReport(dom, { status: "error", error: error.message });
    store.setInspectorTab("report");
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
    commit(() => store.importSnapshot(result.snapshot), `Imported ${file.name}`);
    writeReport(dom, { status: "ok", conversion: result.report });
    store.setInspectorTab("report");
    setInspectorTab("report");
  } catch (error) {
    writeReport(dom, { status: "error", error: error.message });
    store.setInspectorTab("report");
    setInspectorTab("report");
  } finally {
    event.target.value = "";
  }
}

async function inspectPenFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    writeReport(dom, { status: "ok", pen: inspectPen(await file.arrayBuffer(), file.name) });
    store.setInspectorTab("report");
    setInspectorTab("report");
    updateStatus("Inspected .pen file");
  } catch (error) {
    writeReport(dom, { status: "error", error: error.message });
  } finally {
    event.target.value = "";
  }
}

function applyJson() {
  try {
    const parsed = JSON.parse(dom.snapshotInput.value);
    commit(() => store.importSnapshot(parsed), "JSON applied");
  } catch (error) {
    writeReport(dom, { status: "error", error: error.message });
    store.setInspectorTab("report");
    setInspectorTab("report");
  }
}

function fitCanvas() {
  fitCanvasView(dom, store.state);
}

function undo() {
  if (!store.undo()) return;
  renderAll();
  updateStatus("Undo");
}

function redo() {
  if (!store.redo()) return;
  renderAll();
  updateStatus("Redo");
}
