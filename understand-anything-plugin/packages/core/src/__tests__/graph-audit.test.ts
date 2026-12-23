import { describe, expect, it } from "vitest";
import {
  auditGraph,
  formatGraphAuditReport,
} from "../graph-audit.js";

function cleanGraph(): Record<string, unknown> {
  return {
    version: "1.0.0",
    project: {
      name: "audit-project",
      languages: ["typescript"],
      frameworks: [],
      description: "Audit fixture",
      analyzedAt: "2026-12-23T00:00:00.000Z",
      gitCommitHash: "abc123",
    },
    nodes: [
      { id: "file:src/a.ts", type: "file", name: "a.ts", filePath: "src/a.ts", lineRange: [1, 10], summary: "Entry", tags: [], complexity: "simple" },
      { id: "function:src/a.ts:run", type: "function", name: "run", filePath: "src/a.ts", lineRange: [2, 8], summary: "Run", tags: [], complexity: "simple" },
      { id: "file:src/b.ts", type: "file", name: "b.ts", filePath: "src/b.ts", summary: "Target", tags: [], complexity: "simple" },
    ],
    edges: [
      { source: "file:src/a.ts", target: "file:src/b.ts", type: "imports", direction: "forward", weight: 0.7 },
      { source: "file:src/a.ts", target: "function:src/a.ts:run", type: "contains", direction: "forward", weight: 1 },
    ],
    layers: [
      {
        id: "layer:core",
        name: "Core",
        description: "Core layer",
        nodeIds: ["file:src/a.ts", "file:src/b.ts", "function:src/a.ts:run"],
      },
    ],
    tour: [
      { order: 1, title: "Start", description: "Start here", nodeIds: ["file:src/a.ts"] },
    ],
  };
}

function findingsOf(graph: unknown) {
  return auditGraph(graph).findings;
}

describe("auditGraph", () => {
  it("accepts a clean graph and formats a readable report", () => {
    const report = auditGraph(cleanGraph());
    expect(report.ok).toBe(true);
    expect(report.counts).toEqual({ nodes: 3, edges: 2, layers: 1, tourSteps: 1, errors: 0, warnings: 0 });
    expect(report.findings).toEqual([]);
    const text = formatGraphAuditReport(report, { title: "structural graph" });
    expect(text).toContain("# Graph audit: structural graph");
    expect(text).toContain("**Status:** OK (0 errors, 0 warnings)");
    expect(text).toContain("**Contents:** 3 nodes, 2 edges, 1 layer, 1 tour step");
    expect(text).toContain("No integrity issues found.");
  });

  it("reports invalid top-level input and non-array collections", () => {
    for (const value of [null, [], "graph", 42]) {
      const report = auditGraph(value);
      expect(report.ok).toBe(false);
      expect(report.counts).toEqual({ nodes: 0, edges: 0, layers: 0, tourSteps: 0, errors: 1, warnings: 0 });
      expect(report.findings[0]).toMatchObject({ severity: "error", code: "invalid-graph", path: "$" });
    }
    const malformed = auditGraph({ nodes: "x", edges: {}, layers: 1, tour: null });
    expect(malformed.counts.errors).toBe(4);
    expect(malformed.findings.map((finding) => finding.path)).toEqual(["nodes", "edges", "layers", "tour"]);
    expect(formatGraphAuditReport(malformed)).toContain("**Status:** FAILED (4 errors, 0 warnings)");
  });

  it("flags unknown node types, duplicate ids, malformed nodes, and bad line ranges", () => {
    const graph = cleanGraph();
    (graph.nodes as unknown[]).push(
      { id: "file:src/a.ts", type: "file", name: "duplicate", summary: "", tags: [], complexity: "simple" },
      { id: "weird:node", type: "Partial class split by concern; prose layout lives apart", name: "weird", summary: "", tags: [], complexity: "simple" },
      { id: "", type: "file", name: "missing id", summary: "", tags: [], complexity: "simple" },
      { id: "file:src/bad-range.ts", type: "file", name: "b.ts", lineRange: [9, 3], summary: "", tags: [], complexity: "simple" },
      { id: "file:src/zero-range.ts", type: "file", name: "z.ts", lineRange: [0, 2], summary: "", tags: [], complexity: "simple" },
      "not-a-node",
    );
    const findings = findingsOf(graph);
    expect(findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: "error", code: "duplicate-node-id", path: "nodes[3].id" }),
      expect.objectContaining({ severity: "error", code: "unknown-node-type", path: "nodes[4].type" }),
      expect.objectContaining({ severity: "error", code: "invalid-node", path: "nodes[5].id" }),
      expect.objectContaining({ severity: "warning", code: "invalid-line-range", path: "nodes[6].lineRange" }),
      expect.objectContaining({ severity: "warning", code: "invalid-line-range", path: "nodes[7].lineRange" }),
      expect.objectContaining({ severity: "error", code: "invalid-node", path: "nodes[8]" }),
    ]));
    expect(auditGraph(graph).ok).toBe(false);
  });

  it("reports edge referential errors and advisory edge warnings", () => {
    const graph = cleanGraph();
    (graph.edges as unknown[]).push(
      { source: "file:src/a.ts", target: "file:src/missing.ts", type: "imports", direction: "forward", weight: 0.5 },
      { source: "file:src/missing-source.ts", target: "file:src/b.ts", type: "calls", direction: "forward", weight: 0.5 },
      { source: "file:src/a.ts", target: "file:src/b.ts", type: "made_up", direction: "forward", weight: 0.5 },
      { source: "file:src/a.ts", target: "file:src/b.ts", type: "imports", direction: "forward", weight: 0.7 },
      { source: "file:src/a.ts", target: "file:src/a.ts", type: "imports", direction: "forward", weight: 0.7 },
      { source: "file:src/a.ts", target: "file:src/a.ts", type: "calls", direction: "forward", weight: 0.7 },
      { source: "file:src/a.ts", target: "file:src/b.ts", type: "depends_on", direction: "forward", weight: 1.5 },
      { source: "file:src/a.ts", type: "depends_on", direction: "forward", weight: 0.5 },
      "not-an-edge",
    );
    const findings = findingsOf(graph);
    expect(findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: "error", code: "dangling-edge", path: "edges[2].target" }),
      expect.objectContaining({ severity: "error", code: "dangling-edge", path: "edges[3].source" }),
      expect.objectContaining({ severity: "error", code: "unknown-edge-type", path: "edges[4].type" }),
      expect.objectContaining({ severity: "warning", code: "duplicate-edge", path: "edges[5]" }),
      expect.objectContaining({ severity: "warning", code: "self-loop", path: "edges[6]" }),
      expect.objectContaining({ severity: "warning", code: "invalid-weight", path: "edges[8].weight" }),
      expect.objectContaining({ severity: "error", code: "invalid-edge", path: "edges[9]" }),
      expect.objectContaining({ severity: "error", code: "invalid-edge", path: "edges[10]" }),
    ]));
    expect(findings.some((finding) => finding.path === "edges[7]" && finding.code === "self-loop")).toBe(false);
  });

  it("validates layer membership, duplicate layers, and container labels", () => {
    const graph = cleanGraph();
    (graph.layers as unknown[]).push(
      { id: "layer:core", name: "Duplicate", description: "", nodeIds: [] },
      {
        id: "layer:other",
        name: "Other",
        description: "",
        nodeIds: ["file:src/a.ts", "file:src/a.ts", "file:src/ghost.ts"],
        containerLabels: [
          { name: "Good", nodeIds: ["file:src/a.ts", "file:src/a.ts", "file:src/ghost2.ts"] },
          { name: "", nodeIds: [] },
          { name: "NoIds" },
        ],
      },
      { name: "Missing id", description: "", nodeIds: "nope" },
      "not-a-layer",
    );
    const findings = findingsOf(graph);
    expect(findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: "error", code: "duplicate-layer-id", path: "layers[1].id" }),
      expect.objectContaining({ severity: "warning", code: "duplicate-layer-node", path: "layers[2].nodeIds[1]" }),
      expect.objectContaining({ severity: "error", code: "dangling-layer-node", path: "layers[2].nodeIds[2]" }),
      expect.objectContaining({ severity: "warning", code: "duplicate-layer-node", path: "layers[2].containerLabels[0].nodeIds[1]" }),
      expect.objectContaining({ severity: "error", code: "dangling-container-label-node", path: "layers[2].containerLabels[0].nodeIds[2]" }),
      expect.objectContaining({ severity: "warning", code: "empty-container-label", path: "layers[2].containerLabels[1]" }),
      expect.objectContaining({ severity: "warning", code: "empty-container-label", path: "layers[2].containerLabels[2]" }),
      expect.objectContaining({ severity: "error", code: "invalid-layer", path: "layers[3].id" }),
      expect.objectContaining({ severity: "error", code: "invalid-layer", path: "layers[3].nodeIds" }),
      expect.objectContaining({ severity: "error", code: "invalid-layer", path: "layers[4]" }),
    ]));
  });

  it("validates tour steps and unlayered file nodes", () => {
    const graph = cleanGraph();
    (graph.tour as unknown[]).push(
      { order: 1, title: "Dup", description: "", nodeIds: ["file:src/ghost.ts"] },
      { order: 2.5, title: "Bad order", description: "", nodeIds: "not-array" },
      { order: 3, title: "Bad member", description: "", nodeIds: [7] },
      "not-a-step",
    );
    // Remove b.ts from the layer so it becomes unlayered.
    (graph.layers as Array<{ nodeIds: string[] }>)[0].nodeIds = ["file:src/a.ts", "function:src/a.ts:run"];
    const report = auditGraph(graph);
    expect(report.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: "warning", code: "duplicate-tour-order", path: "tour[1].order" }),
      expect.objectContaining({ severity: "error", code: "dangling-tour-node", path: "tour[1].nodeIds[0]" }),
      expect.objectContaining({ severity: "warning", code: "invalid-tour-step", path: "tour[2].order" }),
      expect.objectContaining({ severity: "error", code: "invalid-tour-step", path: "tour[2].nodeIds" }),
      expect.objectContaining({ severity: "warning", code: "invalid-tour-step", path: "tour[3].nodeIds[0]" }),
      expect.objectContaining({ severity: "error", code: "invalid-tour-step", path: "tour[4]" }),
      expect.objectContaining({ severity: "warning", code: "unlayered-file", path: "nodes[2]" }),
    ]));
    expect(report.findings.some((finding) => finding.code === "unlayered-file" && finding.path === "nodes[1]")).toBe(false);

    // No layers means unlayered files are not suspicious.
    const noLayers = cleanGraph();
    noLayers.layers = [];
    expect(findingsOf(noLayers).some((finding) => finding.code === "unlayered-file")).toBe(false);
  });

  it("groups errors and warnings with codes and paths in the formatted report", () => {
    const graph = cleanGraph();
    (graph.edges as unknown[]).push(
      { source: "file:src/a.ts", target: "file:src/missing.ts", type: "imports", direction: "forward", weight: 0.5 },
      { source: "file:src/a.ts", target: "file:src/a.ts", type: "imports", direction: "forward", weight: 0.5 },
    );
    const report = auditGraph(graph);
    expect(report.ok).toBe(false);
    const text = formatGraphAuditReport(report);
    expect(text).toContain("# Graph audit: knowledge graph");
    expect(text).toContain("**Status:** FAILED (1 error, 1 warning)");
    expect(text).toContain("## Errors (1)");
    expect(text).toContain("- **dangling-edge** at `edges[2].target`: Edge target \"file:src/missing.ts\" does not exist in nodes");
    expect(text).toContain("## Warnings (1)");
    expect(text).toContain("- **self-loop** at `edges[3]`: Self-loop imports edge on \"file:src/a.ts\"");
  });
});
