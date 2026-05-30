import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildSnapshot, EXAMPLE_BLUEPRINTS } from "./blueprints";

const EXAMPLES_DIR = fileURLToPath(new URL(".", import.meta.url));

const BASIC_EXAMPLE = {
  id: "basic-network",
  title: "Basic Network",
  complexity: "simple",
  description: "Client, gateway, and database starter topology.",
  file: "basic.topoboard.json",
  nodes: 3,
  edges: 2,
};

const GENERATED_EXAMPLES = EXAMPLE_BLUEPRINTS.map((blueprint) => {
  const snapshot = buildSnapshot(blueprint);
  return {
    id: blueprint.id,
    title: blueprint.title,
    complexity: blueprint.complexity,
    description: blueprint.description,
    file: `designs/${blueprint.id}.topoboard.json`,
    nodes: snapshot.nodes.length,
    edges: snapshot.edges.length,
  };
});

export const EXAMPLE_CATALOG = [BASIC_EXAMPLE, ...GENERATED_EXAMPLES];

export function listExamples(options = {}) {
  const complexity = String(options.complexity || "").trim().toLowerCase();
  return complexity
    ? EXAMPLE_CATALOG.filter((example) => example.complexity === complexity)
    : EXAMPLE_CATALOG;
}

export function findExample(id) {
  const wanted = String(id || "").trim();
  return EXAMPLE_CATALOG.find((example) => example.id === wanted) || null;
}

export function exampleFilePath(example) {
  return join(EXAMPLES_DIR, example.file);
}

export async function readExampleSnapshot(id) {
  const example = findExample(id);
  if (!example) throw new Error(`Unknown example '${id}'.`);
  return JSON.parse(await readFile(exampleFilePath(example), "utf8"));
}
