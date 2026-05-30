import { normalizeColor } from "../../blocks/registry";
import { escapeAttr, escapeHtml } from "../../lib/template";

export function renderEdges({ dom, store, renderAll }) {
  const { state } = store;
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
    const stroke = normalizeColor(edge.data?.strokeColor || edge.style?.strokeColor, "#44546a");
    const label = edge.data?.label || "";
    return `
      <path class="edge-hit ${selected}" data-edge-id="${escapeAttr(edge.id)}" d="${path}"></path>
      <path class="edge-path ${selected}" d="${path}" marker-end="url(#arrow)" style="stroke:${stroke}"></path>
      ${label ? `<text class="edge-label" x="${midX}" y="${midY}" text-anchor="middle">${escapeHtml(label)}</text>` : ""}
    `;
  }).join("");
  dom.edgeLayer.innerHTML = marker + paths;
  if (state.viewMode === "preview") return;
  dom.edgeLayer.querySelectorAll("[data-edge-id]").forEach((element) => {
    element.addEventListener("click", (event) => {
      event.stopPropagation();
      store.selectEdge(element.dataset.edgeId);
      store.setInspectorTab("inspect");
      renderAll();
    });
  });
}
