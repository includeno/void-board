#!/usr/bin/env bun
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { findExample, listExamples, readExampleSnapshot } from "../examples/catalog";
import { normalizeSnapshot, validateSnapshot } from "../src/format/core";
import { drawioToTopoBoard, topoboardToDrawio } from "../src/format/drawio";
import { inspectPen } from "../src/format/pen-inspect";

const VERSION = "0.0.17";

async function main(argv) {
  const [command, ...rest] = argv;
  if (!command || command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return 0;
  }
  if (command === "version" || command === "--version" || command === "-v") {
    console.log(VERSION);
    return 0;
  }

  const flags = parseFlags(rest);

  if (command === "validate") return validateCommand(flags);
  if (command === "export") return exportCommand(flags);
  if (command === "import") return importCommand(flags);
  if (command === "inspect") return inspectCommand(flags);
  if (command === "examples") return examplesCommand(flags);
  if (command === "example") return exampleCommand(flags);

  throw new CliError(`Unknown command '${command}'.`, 2);
}

async function validateCommand(flags) {
  const inputPath = requireInput(flags, "validate");
  const snapshot = normalizeSnapshot(JSON.parse(await readFile(inputPath, "utf8")));
  const result = validateSnapshot(snapshot);
  if (flags.json) {
    console.log(JSON.stringify({ ok: result.ok, validation: result, summary: summarize(snapshot) }, null, 2));
  } else if (result.ok) {
    console.log(`OK ${inputPath}: ${snapshot.nodes.length} nodes, ${snapshot.edges.length} edges`);
  } else {
    console.error(`Invalid ${inputPath}`);
    for (const error of result.errors) console.error(`- ${error.code}: ${error.message}`);
  }
  return result.ok ? 0 : 1;
}

async function exportCommand(flags) {
  const inputPath = requireInput(flags, "export");
  const format = flags.format || "drawio";
  if (format !== "drawio") throw new CliError(`Unsupported export format '${format}'.`, 2);
  const outputPath = requireOutput(flags);
  const snapshot = normalizeSnapshot(JSON.parse(await readFile(inputPath, "utf8")));
  const result = topoboardToDrawio(snapshot, { pageName: flags.page || "TopoBoard", preserveTopoBoardMetadata: true });
  await writeOutput(outputPath, result.xml);
  console.log(`Exported ${outputPath}: ${result.report.converted.nodes} nodes, ${result.report.converted.edges} edges`);
  if (flags.json) console.log(JSON.stringify(result.report, null, 2));
  return 0;
}

async function importCommand(flags) {
  const inputPath = requireInput(flags, "import");
  const outputPath = requireOutput(flags);
  const ext = extname(inputPath).toLowerCase();
  if (ext !== ".drawio" && ext !== ".xml") {
    throw new CliError(`Only uncompressed .drawio/.xml import is supported in ${VERSION}.`, 2);
  }
  const result = drawioToTopoBoard(await readFile(inputPath, "utf8"), { fileName: inputPath });
  await writeOutput(outputPath, `${JSON.stringify(result.snapshot, null, 2)}\n`);
  console.log(`Imported ${outputPath}: ${result.snapshot.nodes.length} nodes, ${result.snapshot.edges.length} edges`);
  if (flags.json) console.log(JSON.stringify(result.report, null, 2));
  return 0;
}

async function inspectCommand(flags) {
  const inputPath = requireInput(flags, "inspect");
  const result = inspectPen(await readFile(inputPath), inputPath);
  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`Format: ${result.detectedFormat}`);
    console.log(`Support: ${result.supportDepth}`);
    console.log(`Confidence: ${result.confidence}`);
    console.log(`Next: ${result.nextAction}`);
    for (const signal of result.signals) console.log(`- ${signal}`);
  }
  return 0;
}

async function examplesCommand(flags) {
  const examples = listExamples({ complexity: flags.complexity });
  if (flags.json) {
    console.log(JSON.stringify({ count: examples.length, examples }, null, 2));
    return 0;
  }
  console.log("ID\tComplexity\tNodes\tEdges\tTitle");
  for (const example of examples) {
    console.log(`${example.id}\t${example.complexity}\t${example.nodes}\t${example.edges}\t${example.title}`);
  }
  return 0;
}

async function exampleCommand(flags) {
  const id = flags._[0];
  if (!id) throw new CliError("Missing example id for 'example'.", 2);
  const example = findExample(id);
  if (!example) throw new CliError(`Unknown example '${id}'.`, 2);
  const snapshot = await readExampleSnapshot(example.id);
  const payload = `${JSON.stringify(snapshot, null, 2)}\n`;
  if (flags.output) {
    await writeOutput(requireOutput(flags), payload);
    console.log(`Wrote ${flags.output}: ${example.title}`);
  } else {
    console.log(payload.trimEnd());
  }
  return 0;
}

function parseFlags(args) {
  const flags = { _: [] };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "-o" || arg === "--output") {
      flags.output = args[++index];
    } else if (arg === "--format" || arg === "-f") {
      flags.format = args[++index];
    } else if (arg === "--page") {
      flags.page = args[++index];
    } else if (arg === "--complexity") {
      flags.complexity = args[++index];
    } else if (arg === "--json") {
      flags.json = true;
    } else if (arg.startsWith("-")) {
      throw new CliError(`Unknown flag '${arg}'.`, 2);
    } else {
      flags._.push(arg);
    }
  }
  return flags;
}

function requireInput(flags, command) {
  const input = flags._[0];
  if (!input) throw new CliError(`Missing input file for '${command}'.`, 2);
  return resolve(input);
}

function requireOutput(flags) {
  if (!flags.output) throw new CliError("Missing output file. Use -o <path>.", 2);
  return resolve(flags.output);
}

async function writeOutput(path, contents) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents);
}

function summarize(snapshot) {
  return {
    nodes: snapshot.nodes.length,
    edges: snapshot.edges.length,
    groups: snapshot.groups.length,
  };
}

function printHelp() {
  const bin = fileURLToPath(import.meta.url).split("/").pop();
  console.log(`TopoBoard CLI ${VERSION}

Usage:
  ${bin} validate <snapshot.json> [--json]
  ${bin} export <snapshot.json> --format drawio -o <file.drawio> [--page name] [--json]
  ${bin} import <file.drawio> -o <snapshot.json> [--json]
  ${bin} inspect <file.pen> [--json]
  ${bin} examples [--complexity simple|medium|complex|enterprise] [--json]
  ${bin} example <id> [-o <snapshot.json>]
  ${bin} version
`);
}

class CliError extends Error {
  constructor(message, exitCode = 1) {
    super(message);
    this.exitCode = exitCode;
  }
}

main(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
}).catch((error) => {
  if (error instanceof CliError) {
    console.error(error.message);
    process.exitCode = error.exitCode;
  } else if (error?.details?.errors) {
    console.error(error.message);
    for (const detail of error.details.errors) console.error(`- ${detail.code}: ${detail.message}`);
    process.exitCode = 1;
  } else {
    console.error(error?.stack || String(error));
    process.exitCode = 1;
  }
});
