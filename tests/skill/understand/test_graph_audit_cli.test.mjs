import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = resolve("understand-anything-plugin/scripts/audit-graph.mjs");
const roots = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function cleanGraph() {
  return {
    version: "1.0.0",
    project: {
      name: "audit-fixture",
      languages: ["typescript"],
      frameworks: [],
      description: "CLI audit fixture",
      analyzedAt: "2026-12-23T00:00:00.000Z",
      gitCommitHash: "abc123",
    },
    nodes: [
      { id: "file:src/a.ts", type: "file", name: "a.ts", filePath: "src/a.ts", summary: "Entry", tags: [], complexity: "simple" },
      { id: "file:src/b.ts", type: "file", name: "b.ts", filePath: "src/b.ts", summary: "Target", tags: [], complexity: "simple" },
    ],
    edges: [
      { source: "file:src/a.ts", target: "file:src/b.ts", type: "imports", direction: "forward", weight: 0.7 },
    ],
    layers: [
      { id: "layer:core", name: "Core", description: "Core layer", nodeIds: ["file:src/a.ts", "file:src/b.ts"] },
    ],
    tour: [
      { order: 1, title: "Start", description: "Start here", nodeIds: ["file:src/a.ts"] },
    ],
  };
}

function makeProject({ filename = "knowledge-graph.json", graph = cleanGraph(), legacy = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), "ua-graph-audit-"));
  roots.push(root);
  const dir = join(root, legacy ? ".understand-anything" : ".ua");
  mkdirSync(dir, { recursive: true });
  if (graph !== null) writeFileSync(join(dir, filename), JSON.stringify(graph));
  return { root, dir };
}

function runAudit(args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
}

describe("audit-graph.mjs", () => {
  it("passes a clean graph and reports the summary", () => {
    const { root, dir } = makeProject();
    const result = runAudit(["--project", root]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("**Status:** OK (0 errors, 0 warnings)");
    expect(result.stdout).toContain("**Contents:** 2 nodes, 1 edge, 1 layer, 1 tour step");
    expect(result.stdout).toContain("No integrity issues found.");
    expect(result.stdout).toContain(join(dir, "knowledge-graph.json"));
  });

  it("prints JSON and exits 1 for graphs with integrity errors", () => {
    const graph = cleanGraph();
    graph.edges.push({ source: "file:src/a.ts", target: "file:src/missing.ts", type: "imports", direction: "forward", weight: 0.5 });
    graph.nodes.push({ id: "file:src/c.ts", type: "file", name: "c.ts", filePath: "src/c.ts", summary: "Unlayered", tags: [], complexity: "simple" });
    const { root } = makeProject({ graph });

    const result = runAudit(["--project", root, "--json"]);
    expect(result.status).toBe(1);
    const report = JSON.parse(result.stdout);
    expect(report.kind).toBe("structural");
    expect(report.graph).toContain("knowledge-graph.json");
    expect(report.ok).toBe(false);
    expect(report.counts).toMatchObject({ nodes: 3, edges: 2, errors: 1, warnings: 1 });
    expect(report.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: "error", code: "dangling-edge", path: "edges[1].target" }),
      expect.objectContaining({ severity: "warning", code: "unlayered-file", path: "nodes[2]" }),
    ]));
  });

  it("treats warnings as failures only with --strict", () => {
    const graph = cleanGraph();
    graph.nodes.push({ id: "file:src/c.ts", type: "file", name: "c.ts", filePath: "src/c.ts", summary: "Unlayered", tags: [], complexity: "simple" });
    const { root } = makeProject({ graph });

    const normal = runAudit(["--project", root]);
    expect(normal.status).toBe(0);
    expect(normal.stdout).toContain("**Status:** OK (0 errors, 1 warning)");
    expect(normal.stdout).toContain("**unlayered-file** at `nodes[2]`");

    const strict = runAudit(["--project", root, "--strict"]);
    expect(strict.status).toBe(1);
    expect(strict.stdout).toContain("**Status:** OK (0 errors, 1 warning)");
  });

  it("audits the domain graph and supports the legacy data directory", () => {
    const domainGraph = cleanGraph();
    domainGraph.nodes.push({ id: "domain:sales", type: "domain", name: "Sales", summary: "Sales domain", tags: [], complexity: "simple" });
    const { root, dir } = makeProject({ filename: "domain-graph.json", graph: domainGraph, legacy: true });

    const result = runAudit(["--project", root, "--graph", "domain"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`domain graph at ${join(dir, "domain-graph.json")}`);
    expect(result.stdout).toContain("**Contents:** 3 nodes");
  });

  it("exits 2 for usage, missing graph, malformed JSON, and incomplete publication", () => {
    const badSelection = runAudit(["--graph", "bogus"]);
    expect(badSelection.status).toBe(2);
    expect(badSelection.stderr).toContain('--graph must be "structural" or "domain"');

    const missingDir = join(tmpdir(), "ua-graph-audit-does-not-exist");
    const missingProject = runAudit(["--project", missingDir]);
    expect(missingProject.status).toBe(2);
    expect(missingProject.stderr).toContain("Project directory not found");

    const { root } = makeProject({ graph: null });
    const missing = runAudit(["--project", root]);
    expect(missing.status).toBe(2);
    expect(missing.stderr).toContain("No structural graph found");
    expect(missing.stderr).toContain("Run /understand first");

    const { root: malformedRoot, dir: malformedDir } = makeProject({ graph: null });
    writeFileSync(join(malformedDir, "knowledge-graph.json"), "{not json");
    const malformed = runAudit(["--project", malformedRoot]);
    expect(malformed.status).toBe(2);
    expect(malformed.stderr).toContain("Failed to read");

    const { root: blockedRoot, dir: blockedDir } = makeProject();
    writeFileSync(join(blockedDir, "publication.json"), "{}");
    const blocked = runAudit(["--project", blockedRoot]);
    expect(blocked.status).toBe(2);
    expect(blocked.stderr).toContain("publication");

    const help = runAudit(["--help"]);
    expect(help.status).toBe(0);
    expect(help.stdout).toContain("Usage: audit-graph.mjs");
  });
});
