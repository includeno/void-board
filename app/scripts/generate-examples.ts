#!/usr/bin/env bun
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildSnapshot, EXAMPLE_BLUEPRINTS } from "../examples/blueprints";

const examplesDir = fileURLToPath(new URL("../examples/designs/", import.meta.url));

await mkdir(examplesDir, { recursive: true });

for (const blueprint of EXAMPLE_BLUEPRINTS) {
  const snapshot = buildSnapshot(blueprint);
  const path = join(examplesDir, `${blueprint.id}.topoboard.json`);
  await writeFile(path, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
}

console.log(`Generated ${EXAMPLE_BLUEPRINTS.length} example snapshots.`);
