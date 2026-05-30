export function iconSvg(kind) {
  const common = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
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
