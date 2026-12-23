import { describe, expect, it } from "vitest";
import type { KnowledgeGraph } from "@understand-anything/core";
import {
  findShortestPath,
  formatGraphPath,
} from "../graph-path.js";
import { resolveGraphTarget } from "../explain-builder.js";

function graphFixture(): KnowledgeGraph {
  return {
    version: "1.0.0",
    project: {
      name: "path-project",
      languages: ["typescript"],
      frameworks: [],
      description: "Path finding fixture",
      analyzedAt: "2026-12-23T00:00:00Z",
      gitCommitHash: "abc123",
    },
    nodes: [
      { id: "file:src/a.ts", type: "file", name: "a.ts", filePath: "src/a.ts", summary: "Entry module", tags: [], complexity: "simple" },
      { id: "file:src/b.ts", type: "file", name: "b.ts", filePath: "src/b.ts", summary: "Bridge module", tags: [], complexity: "simple" },
      { id: "file:src/c.ts", type: "file", name: "c.ts", filePath: "src/c.ts", summary: "Leaf module", tags: [], complexity: "simple" },
      { id: "file:src/d.ts", type: "file", name: "d.ts", filePath: "src/d.ts", summary: "Alternate module", tags: [], complexity: "simple" },
      { id: "file:src/e.ts", type: "file", name: "e.ts", filePath: "src/e.ts", summary: "Far module", tags: [], complexity: "simple" },
      { id: "file:src/f.ts", type: "file", name: "f.ts", filePath: "src/f.ts", summary: "Flow source", tags: [], complexity: "simple" },
      { id: "function:src/a.ts:run", type: "function", name: "run", filePath: "src/a.ts", summary: "Runs the entry point", tags: [], complexity: "simple" },
    ],
    edges: [
      { source: "file:src/a.ts", target: "file:src/b.ts", type: "imports", direction: "forward", weight: 0.7, description: "loads b" },
      { source: "file:src/b.ts", target: "file:src/c.ts", type: "imports", direction: "forward", weight: 0.7 },
      { source: "file:src/a.ts", target: "file:src/d.ts", type: "depends_on", direction: "forward", weight: 0.5 },
      { source: "file:src/d.ts", target: "file:src/c.ts", type: "calls", direction: "forward", weight: 0.8 },
      { source: "file:src/c.ts", target: "file:src/e.ts", type: "contains", direction: "forward", weight: 1 },
      // Logical flow runs from f.ts to a.ts even though the stored edge is a.ts -> f.ts.
      { source: "file:src/a.ts", target: "file:src/f.ts", type: "depends_on", direction: "backward", weight: 0.6 },
      // Bidirectional link between f.ts and d.ts.
      { source: "file:src/f.ts", target: "file:src/d.ts", type: "related", direction: "bidirectional", weight: 0.4 },
      { source: "file:src/a.ts", target: "function:src/a.ts:run", type: "contains", direction: "forward", weight: 1 },
      // Dangling edge must be ignored rather than failing the search.
      { source: "file:src/a.ts", target: "file:src/missing.ts", type: "imports", direction: "forward", weight: 0.5 },
    ],
    layers: [],
    tour: [],
  };
}

describe("findShortestPath", () => {
  it("returns the shortest chain and breaks ties by graph edge order", () => {
    const graph = graphFixture();
    const result = findShortestPath(graph, "file:src/a.ts", "file:src/c.ts");
    expect(result).not.toBeNull();
    expect(result!.path?.length).toBe(2);
    expect(result!.path?.steps.map((step) => step.node.id)).toEqual([
      "file:src/a.ts",
      "file:src/b.ts",
      "file:src/c.ts",
    ]);
    expect(result!.path?.steps.map((step) => step.edge?.type ?? null)).toEqual([
      null,
      "imports",
      "imports",
    ]);
    expect(result!.path?.steps.map((step) => step.reversed)).toEqual([false, false, false]);
    expect(result!.depthLimited).toBe(false);
    expect(result!.visited).toBeGreaterThanOrEqual(3);
  });

  it("traverses edges in either direction by default", () => {
    const graph = graphFixture();
    const result = findShortestPath(graph, "file:src/c.ts", "file:src/a.ts");
    expect(result?.path?.length).toBe(2);
    expect(result?.path?.steps.map((step) => step.node.id)).toEqual([
      "file:src/c.ts",
      "file:src/b.ts",
      "file:src/a.ts",
    ]);
    expect(result?.path?.steps.map((step) => step.reversed)).toEqual([false, true, true]);
    expect(result?.path?.directed).toBe(false);
  });

  it("follows edge direction and backward/bidirectional semantics when directed", () => {
    const graph = graphFixture();
    const forward = findShortestPath(graph, "file:src/a.ts", "file:src/c.ts", { directed: true });
    expect(forward?.path?.steps.map((step) => step.node.id)).toEqual([
      "file:src/a.ts",
      "file:src/b.ts",
      "file:src/c.ts",
    ]);
    const backwardAttempt = findShortestPath(graph, "file:src/c.ts", "file:src/a.ts", { directed: true });
    expect(backwardAttempt?.path).toBeNull();
    // direction: "backward" traverses stored target -> stored source.
    const logicalBackward = findShortestPath(graph, "file:src/f.ts", "file:src/a.ts", { directed: true });
    expect(logicalBackward?.path?.steps.map((step) => step.node.id)).toEqual([
      "file:src/f.ts",
      "file:src/a.ts",
    ]);
    expect(logicalBackward?.path?.steps[1].edge?.direction).toBe("backward");
    expect(logicalBackward?.path?.steps[1].reversed).toBe(true);
    // direction: "bidirectional" is traversable both ways.
    const bidirectionalForward = findShortestPath(graph, "file:src/f.ts", "file:src/d.ts", { directed: true });
    expect(bidirectionalForward?.path?.steps.map((step) => step.node.id)).toEqual([
      "file:src/f.ts",
      "file:src/d.ts",
    ]);
    const bidirectionalReverse = findShortestPath(graph, "file:src/d.ts", "file:src/f.ts", { directed: true });
    expect(bidirectionalReverse?.path?.steps.map((step) => step.node.id)).toEqual([
      "file:src/d.ts",
      "file:src/f.ts",
    ]);
    expect(bidirectionalReverse?.path?.steps[1].reversed).toBe(true);
  });

  it("respects maxDepth and reports depth-limited searches", () => {
    const graph = graphFixture();
    const tooShallow = findShortestPath(graph, "file:src/a.ts", "file:src/e.ts", { maxDepth: 2 });
    expect(tooShallow?.path).toBeNull();
    expect(tooShallow?.depthLimited).toBe(true);
    const enough = findShortestPath(graph, "file:src/a.ts", "file:src/e.ts", { maxDepth: 3 });
    expect(enough?.path?.steps.map((step) => step.node.id)).toEqual([
      "file:src/a.ts",
      "file:src/b.ts",
      "file:src/c.ts",
      "file:src/e.ts",
    ]);
    expect(enough?.depthLimited).toBe(false);
    const zeroDepth = findShortestPath(graph, "file:src/a.ts", "file:src/c.ts", { maxDepth: 0 });
    expect(zeroDepth?.path).toBeNull();
    expect(zeroDepth?.depthLimited).toBe(true);
  });

  it("restricts traversal to requested edge types", () => {
    const graph = graphFixture();
    expect(findShortestPath(graph, "file:src/a.ts", "file:src/c.ts", { edgeTypes: ["calls"] })?.path).toBeNull();
    const callsOnly = findShortestPath(graph, "file:src/d.ts", "file:src/c.ts", { edgeTypes: ["calls"] });
    expect(callsOnly?.path?.steps.map((step) => step.node.id)).toEqual([
      "file:src/d.ts",
      "file:src/c.ts",
    ]);
    expect(findShortestPath(graph, "file:src/a.ts", "file:src/b.ts", { edgeTypes: [] })?.path).toBeNull();
  });

  it("handles identical endpoints, missing nodes, and invalid limits", () => {
    const graph = graphFixture();
    const same = findShortestPath(graph, "file:src/a.ts", "file:src/a.ts");
    expect(same?.path?.length).toBe(0);
    expect(same?.path?.steps).toHaveLength(1);
    expect(same?.visited).toBe(1);
    expect(findShortestPath(graph, "file:src/nope.ts", "file:src/a.ts")).toBeNull();
    expect(findShortestPath(graph, "file:src/a.ts", "file:src/nope.ts")).toBeNull();
    expect(() => findShortestPath(graph, "file:src/a.ts", "file:src/b.ts", { maxDepth: -1 })).toThrow(RangeError);
    expect(() => findShortestPath(graph, "file:src/a.ts", "file:src/b.ts", { maxDepth: 1.5 })).toThrow(RangeError);
  });
});

describe("formatGraphPath", () => {
  it("renders nodes, relationship details, descriptions, and reversed traversal", () => {
    const graph = graphFixture();
    const forward = findShortestPath(graph, "file:src/a.ts", "file:src/c.ts")!.path!;
    const text = formatGraphPath(forward);
    expect(text).toContain("# Path: a.ts → c.ts");
    expect(text).toContain("**Length:** 2 hops (undirected traversal)");
    expect(text).toContain("**From:** **a.ts** (`file:src/a.ts`, file) — Entry module");
    expect(text).toContain("1. **a.ts** (`file:src/a.ts`, file) — Entry module");
    expect(text).toContain("↳ `imports` (forward, weight 0.7) — loads b");
    expect(text).toContain("3. **c.ts** (`file:src/c.ts`, file) — Leaf module");

    const reverse = findShortestPath(graph, "file:src/c.ts", "file:src/a.ts")!.path!;
    const reverseText = formatGraphPath(reverse);
    expect(reverseText).toContain("traversed target → source");
    expect(formatGraphPath(findShortestPath(graph, forward.from.id, forward.from.id)!.path!))
      .toContain("**Length:** 0 hops");
  });
});

describe("resolveGraphTarget", () => {
  it("resolves exact IDs, paths, file:function targets, and ranks unresolved candidates", () => {
    const graph = graphFixture();
    expect(resolveGraphTarget(graph, "file:src/a.ts").targetNode?.id).toBe("file:src/a.ts");
    expect(resolveGraphTarget(graph, "src/b.ts").targetNode?.id).toBe("file:src/b.ts");
    expect(resolveGraphTarget(graph, "src/a.ts:run").targetNode?.id).toBe("function:src/a.ts:run");
    const unresolved = resolveGraphTarget(graph, "module");
    expect(unresolved.targetNode).toBeNull();
    expect(unresolved.candidates.length).toBeGreaterThan(0);
  });
});
