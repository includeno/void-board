export const sampleSnapshot = {
  version: "1",
  nodes: [
    {
      id: "client",
      type: "infra",
      position: { x: 80, y: 120 },
      width: 150,
      height: 78,
      data: { label: "Client", blockId: "server" },
      style: { width: 150, height: 78 },
    },
    {
      id: "gateway",
      type: "infra",
      position: { x: 320, y: 120 },
      width: 170,
      height: 78,
      data: { label: "Gateway", blockId: "proxy" },
      style: { width: 170, height: 78 },
    },
    {
      id: "database",
      type: "infra",
      position: { x: 590, y: 120 },
      width: 160,
      height: 86,
      data: { label: "Postgres", blockId: "database" },
      style: { width: 160, height: 86 },
    },
  ],
  edges: [
    { id: "edge-client-gateway", source: "client", target: "gateway", type: "labeled", data: { label: "HTTPS" } },
    { id: "edge-gateway-db", source: "gateway", target: "database", type: "labeled", data: { label: "SQL" } },
  ],
  groups: [],
  customBlocks: [],
  settings: { theme: "light" },
};
