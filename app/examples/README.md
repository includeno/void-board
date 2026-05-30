# TopoBoard Examples

This directory contains TopoBoard snapshot examples across simple, medium,
complex, and enterprise-scale architecture diagrams.

Use the CLI to discover and materialize examples:

```bash
bun ./bin/topoboard.ts examples
bun ./bin/topoboard.ts examples --json
bun ./bin/topoboard.ts example large-saas-platform -o ./out/large-saas-platform.topoboard.json
bun ./bin/topoboard.ts validate ./out/large-saas-platform.topoboard.json
bun ./bin/topoboard.ts export ./out/large-saas-platform.topoboard.json --format drawio -o ./out/large-saas-platform.drawio
```

Use MCP for the same automation path:

```json
{ "name": "list_topoboard_examples", "arguments": {} }
```

```json
{ "name": "get_topoboard_example", "arguments": { "id": "large-saas-platform" } }
```
