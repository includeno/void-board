export function inspectPen(input, fileName = "sample.pen") {
  const bytes = toBytes(input);
  const head = bytes.slice(0, 64);
  const textHead = decodeAscii(head);
  const text = decodeUtf8(bytes);
  const trimmed = text.trimStart();
  const result = {
    fileName,
    sizeBytes: bytes.length,
    detectedFormat: "unknown-binary",
    supportDepth: "unsupported",
    confidence: "low",
    signals: [],
    nextAction: "Collect real .pen fixtures and run format-specific inspection.",
  };

  if (bytes.length === 0) {
    return {
      ...result,
      detectedFormat: "empty",
      supportDepth: "inspect-only",
      signals: ["No bytes found."],
      nextAction: "Create an empty Pencil sample and compare headers.",
    };
  }

  if (head[0] === 0x50 && head[1] === 0x4b) {
    return {
      ...result,
      detectedFormat: "zip-like",
      supportDepth: "inspect-only",
      confidence: "medium",
      signals: ["ZIP magic header PK detected."],
      nextAction: "List archive entries and look for JSON canvas/page manifests.",
    };
  }

  if (textHead.startsWith("SQLite format 3")) {
    return {
      ...result,
      detectedFormat: "sqlite",
      supportDepth: "inspect-only",
      confidence: "high",
      signals: ["SQLite header detected."],
      nextAction: "Inspect tables and look for page/node/object records.",
    };
  }

  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const json = JSON.parse(trimmed);
      return inspectJsonPen(json, result);
    } catch {
      return {
        ...result,
        detectedFormat: "json-like",
        supportDepth: "inspect-only",
        confidence: "medium",
        signals: ["Text begins like JSON but could not be parsed."],
        nextAction: "Validate encoding and compare against a freshly exported .pen file.",
      };
    }
  }

  if (isMostlyText(bytes)) {
    return {
      ...result,
      detectedFormat: "text",
      supportDepth: "inspect-only",
      confidence: "medium",
      signals: [`Readable text header: ${textHead.slice(0, 40)}`],
      nextAction: "Search text for page, node, connector, and asset sections.",
    };
  }

  return {
    ...result,
    signals: [`Binary header hex: ${Array.from(head.slice(0, 16)).map((byte) => byte.toString(16).padStart(2, "0")).join(" ")}`],
  };
}

function inspectJsonPen(json, base) {
  const keys = Array.isArray(json) ? ["array-root"] : Object.keys(json);
  const lowerKeys = keys.map((key) => key.toLowerCase());
  const objectSignals = [];
  for (const key of ["pages", "nodes", "objects", "layers", "connectors", "assets", "components"]) {
    if (lowerKeys.includes(key)) objectSignals.push(`Contains '${key}'.`);
  }

  return {
    ...base,
    detectedFormat: "json",
    supportDepth: objectSignals.length > 0 ? "candidate-import" : "inspect-only",
    confidence: objectSignals.length > 0 ? "high" : "medium",
    signals: [`JSON root keys: ${keys.slice(0, 12).join(", ") || "none"}`, ...objectSignals],
    nextAction: objectSignals.length > 0
      ? "Map JSON pages, nodes, and connectors into TopoBoard snapshot fixtures."
      : "Compare against richer .pen samples before implementing import.",
  };
}

function toBytes(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (typeof input === "string") return new TextEncoder().encode(input);
  return new Uint8Array();
}

function decodeAscii(bytes) {
  return Array.from(bytes).map((byte) => (byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : "\0")).join("");
}

function decodeUtf8(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } catch {
    return "";
  }
}

function isMostlyText(bytes) {
  if (bytes.length === 0) return false;
  const sample = bytes.slice(0, Math.min(bytes.length, 512));
  let printable = 0;
  for (const byte of sample) {
    if (byte === 9 || byte === 10 || byte === 13 || (byte >= 32 && byte <= 126)) printable += 1;
  }
  return printable / sample.length > 0.85;
}
