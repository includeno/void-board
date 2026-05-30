import { labelForNode } from "../format/core";
import { SHAPE_BLOCKS, blocksForSnapshot, customBlocksForSnapshot } from "../blocks/registry";
import { iconSvg } from "../blocks/icons";
import { escapeAttr, escapeHtml } from "../lib/template";

export function renderSidebar({ dom, store, commit, renderAll }) {
  renderPalette({ dom, store, commit });
  renderLayers({ dom, store, renderAll });
}

function renderPalette({ dom, store, commit }) {
  const allBlocks = blocksForSnapshot(store.state.snapshot);
  const coreBlocks = allBlocks.filter((block) => block.builtin);
  const customBlocks = customBlocksForSnapshot(store.state.snapshot);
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
          <input id="customBlockLabel" placeholder="Name, e.g. Redis Cache" />
          <details class="advanced-options">
            <summary>Advanced</summary>
            <input id="customBlockId" placeholder="ID, e.g. redis-cache" />
            <input id="customBlockSubtitle" placeholder="Subtitle, e.g. In-memory cache" />
            <div class="inline-colors">
              <label>Fill <input id="customBlockFill" spellcheck="false" value="#f8fafc" /></label>
              <label>Stroke <input id="customBlockAccent" spellcheck="false" value="#475569" /></label>
            </div>
          </details>
          <button id="addCustomBlockBtn" type="button">Add Block</button>
        </div>
      </details>
    </div>
  `;
  dom.blocksPane.querySelectorAll(".block-chip").forEach((button) => {
    button.addEventListener("click", () => commit(() => store.addPaletteItem(JSON.parse(button.dataset.payload)), "Node added"));
  });
  dom.blocksPane.querySelector("#addCustomBlockBtn")?.addEventListener("click", () => {
    commit(() => store.addCustomBlock({
      id: dom.blocksPane.querySelector("#customBlockId")?.value,
      label: dom.blocksPane.querySelector("#customBlockLabel")?.value,
      subtitle: dom.blocksPane.querySelector("#customBlockSubtitle")?.value,
      fill: dom.blocksPane.querySelector("#customBlockFill")?.value,
      accent: dom.blocksPane.querySelector("#customBlockAccent")?.value,
    }), "Custom block added");
  });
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

function renderLayers({ dom, store, renderAll }) {
  const rows = [...store.state.snapshot.nodes].reverse().map((node) => `
    <button class="layer-row ${node.id === store.state.selectedNodeId ? "is-selected" : ""}" type="button" data-node-id="${escapeAttr(node.id)}">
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
      store.selectNode(button.dataset.nodeId);
      store.setInspectorTab("inspect");
      renderAll();
    });
  });
}
