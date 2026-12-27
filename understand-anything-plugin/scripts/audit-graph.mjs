#!/usr/bin/env node
/**
 * audit-graph.mjs — check a project's published knowledge graph for structural
 * and referential integrity issues without mutating it.
 *
 * Usage:
 *   node understand-anything-plugin/scripts/audit-graph.mjs [options]
 *
 * Options:
 *   --project <dir>        Project directory (default: current directory)
 *   --graph structural|domain  Graph to audit (default: structural)
 *   --json                 Print the report as JSON
 *   --strict               Exit non-zero on warnings as well as errors
 *   -h, --help             Show this help
 *
 * Exit codes: 0 = clean, 1 = audit findings (errors, or warnings with
 * --strict), 2 = usage, I/O, or publication errors.
 */
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { verifyCoreBuild } from "./lib/core-build.mjs";

const { values } = parseArgs({
  options: {
    project: { type: "string" },
    graph: { type: "string", default: "structural" },
    json: { type: "boolean" },
    strict: { type: "boolean" },
    help: { type: "boolean", short: "h" },
  },
});

if (values.help) {
  console.log(`Usage: audit-graph.mjs [--project <dir>] [--graph structural|domain]
  [--json] [--strict]

Checks a project's published knowledge graph for broken references, unknown
node/edge types, duplicate ids, and suspicious data, without changing it.

  --project <dir>            Project directory (default: current directory)
  --graph structural|domain  Graph to audit (default: structural)
  --json                     Print the report as JSON
  --strict                   Treat warnings as failures (exit code 1)
  -h, --help                 Show this help

Exit codes: 0 clean, 1 audit findings, 2 usage/I/O/publication error.`);
  process.exit(0);
}

function fail(message, code = 2) {
  console.error(`Error: ${message}`);
  process.exit(code);
}

const selection = values.graph;
if (selection !== "structural" && selection !== "domain") {
  fail('--graph must be "structural" or "domain".');
}

const pluginRoot = fileURLToPath(new URL("../", import.meta.url));
const coreRoot = resolve(pluginRoot, "packages/core");
try {
  verifyCoreBuild(coreRoot);
} catch (err) {
  fail(err.message);
}
const {
  auditGraph,
  formatGraphAuditReport,
  resolveUaDir,
  assertPublicationComplete,
} = await import(pathToFileURL(resolve(coreRoot, "dist/index.js")).href);

const projectRoot = resolve(values.project ?? process.cwd());
if (!existsSync(projectRoot)) {
  fail(`Project directory not found: ${projectRoot}`);
}

const dataDir = resolveUaDir(projectRoot);
try {
  assertPublicationComplete(dataDir);
} catch (err) {
  fail(err.message);
}

const filename = selection === "domain" ? "domain-graph.json" : "knowledge-graph.json";
const graphPath = join(dataDir, filename);
if (!existsSync(graphPath)) {
  const command = selection === "domain" ? "/understand-domain" : "/understand";
  fail(`No ${selection} graph found at ${graphPath}. Run ${command} first.`);
}

let raw;
try {
  raw = JSON.parse(readFileSync(graphPath, "utf8"));
} catch (err) {
  fail(`Failed to read ${graphPath}: ${err.message}`);
}

const report = auditGraph(raw);
if (values.json) {
  console.log(JSON.stringify({ graph: graphPath, kind: selection, ...report }, null, 2));
} else {
  console.log(formatGraphAuditReport(report, { title: `${selection} graph at ${graphPath}` }));
}

if (!report.ok || (values.strict && report.counts.warnings > 0)) {
  process.exitCode = 1;
}
