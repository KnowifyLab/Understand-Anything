import { describe, it, expect } from "vitest";
import { aggregateContainerEdges, findCrossLayerEdges, indexContainerEdges } from "../edgeAggregation";
import type { GraphEdge, EdgeType, KnowledgeGraph } from "@understand-anything/core/types";

const ce = (source: string, target: string, type: EdgeType = "calls"): GraphEdge => ({
  source,
  target,
  type,
  direction: "forward",
  weight: 1,
});

describe("aggregateContainerEdges", () => {
  it("indexes directed container pairs without collisions and preserves parallel edge order", () => {
    const edges = [ce("one", "two"), ce("two", "one"), ce("one", "two", "imports"), ce("three", "four"), ce("missing", "two")];
    const index = indexContainerEdges(edges, new Map([["one", "a|b"], ["two", "c"], ["three", "a"], ["four", "b|c"]]));
    expect(index.get("a|b")?.get("c")).toEqual([edges[0], edges[2]]);
    expect(index.get("c")?.get("a|b")).toEqual([edges[1]]);
    expect(index.get("a")?.get("b|c")).toEqual([edges[3]]);
    expect(index.has("missing")).toBe(false);
  });
  it("returns empty arrays for empty input", () => {
    const r = aggregateContainerEdges([], new Map());
    expect(r.intraContainer).toEqual([]);
    expect(r.interContainerAggregated).toEqual([]);
  });

  it("preserves intra-container edges as-is", () => {
    const m = new Map([
      ["a", "auth"],
      ["b", "auth"],
    ]);
    const r = aggregateContainerEdges([ce("a", "b")], m);
    expect(r.intraContainer).toHaveLength(1);
    expect(r.interContainerAggregated).toEqual([]);
  });

  it("merges multiple same-direction inter edges into one", () => {
    const m = new Map([
      ["a", "auth"],
      ["b", "auth"],
      ["c", "cart"],
      ["d", "cart"],
    ]);
    const edges = [ce("a", "c"), ce("a", "d"), ce("b", "c", "imports")];
    const r = aggregateContainerEdges(edges, m);
    expect(r.interContainerAggregated).toHaveLength(1);
    const agg = r.interContainerAggregated[0];
    expect(agg.sourceContainerId).toBe("auth");
    expect(agg.targetContainerId).toBe("cart");
    expect(agg.count).toBe(3);
    expect(agg.edgeTypes.sort()).toEqual(["calls", "imports"]);
  });

  it("treats opposite directions as separate aggregated edges", () => {
    const m = new Map([
      ["a", "auth"],
      ["c", "cart"],
    ]);
    const r = aggregateContainerEdges([ce("a", "c"), ce("c", "a")], m);
    expect(r.interContainerAggregated).toHaveLength(2);
    const dirs = r.interContainerAggregated.map(
      (e) => `${e.sourceContainerId}→${e.targetContainerId}`,
    );
    expect(dirs.sort()).toEqual(["auth→cart", "cart→auth"]);
  });

  it("ignores edges whose endpoints have no container mapping", () => {
    const m = new Map([["a", "auth"]]);
    const r = aggregateContainerEdges([ce("a", "z")], m);
    expect(r.intraContainer).toEqual([]);
    expect(r.interContainerAggregated).toEqual([]);
  });

  it("does not collide when container ids contain the separator character", () => {
    // Pre-fix: key was `${sc} ${tc}` so `("x y", "z")` and `("x", "y z")`
    // would both map to `"x y z"`. Length-prefix on source prevents this.
    const m = new Map([
      ["a", "x y"],
      ["b", "z"],
      ["c", "x"],
      ["d", "y z"],
    ]);
    const r = aggregateContainerEdges([ce("a", "b"), ce("c", "d")], m);
    expect(r.interContainerAggregated).toHaveLength(2);
  });
});

describe("findCrossLayerEdges", () => {
  const sampleGraph = (): KnowledgeGraph => ({
    version: "1.0.0",
    project: {
      name: "demo",
      languages: ["typescript"],
      frameworks: [],
      description: "",
      analyzedAt: "2026-01-01T00:00:00Z",
      gitCommitHash: "abc",
    },
    nodes: [
      { id: "n1", type: "config", name: "urls_tenant.py", summary: "", tags: [], complexity: "simple" },
      { id: "n2", type: "concept", name: "ExtensionRegistry", summary: "", tags: [], complexity: "moderate" },
      { id: "n3", type: "file", name: "bootstrap.py", summary: "", tags: [], complexity: "simple" },
      { id: "n4", type: "file", name: "unrelated.py", summary: "", tags: [], complexity: "simple" },
    ],
    edges: [
      { source: "n1", target: "n2", type: "calls", direction: "forward", weight: 0.9, description: "Mounts dynamic extension URLs" },
      { source: "n2", target: "n3", type: "depends_on", direction: "forward", weight: 0.7 },
      { source: "n1", target: "n3", type: "imports", direction: "forward", weight: 0.5 }, // same layer
      { source: "n4", target: "n2", type: "calls", direction: "forward", weight: 0.5 }, // other layer
    ],
    layers: [
      { id: "L1", name: "Runtime", description: "", nodeIds: ["n1", "n3"] },
      { id: "L2", name: "Registries", description: "", nodeIds: ["n2"] },
      { id: "L3", name: "Other", description: "", nodeIds: ["n4"] },
    ],
    tour: [],
  });

  it("returns exact outbound and inbound pairs normalized to the active layer", () => {
    const result = findCrossLayerEdges(sampleGraph(), "L1", "L2");
    expect(result).toEqual([
      {
        localNodeId: "n3",
        localNodeName: "bootstrap.py",
        remoteNodeId: "n2",
        remoteNodeName: "ExtensionRegistry",
        direction: "in",
        type: "depends_on",
      },
      {
        localNodeId: "n1",
        localNodeName: "urls_tenant.py",
        remoteNodeId: "n2",
        remoteNodeName: "ExtensionRegistry",
        direction: "out",
        type: "calls",
        description: "Mounts dynamic extension URLs",
      },
    ]);
  });

  it("returns empty array when either layer is missing or has no crossing edges", () => {
    const g = sampleGraph();
    expect(findCrossLayerEdges(g, "L1", "missing")).toEqual([]);
    expect(findCrossLayerEdges(g, "L1", "L3")).toEqual([]);
  });

  it("marks bidirectional edges as 'both' and honors optional nodesById map", () => {
    const g = sampleGraph();
    g.edges.push({
      source: "n1",
      target: "n4",
      type: "related",
      direction: "bidirectional",
      weight: 0.5,
    });
    const nodesById = new Map(g.nodes.map((n) => [n.id, n]));
    expect(findCrossLayerEdges(g, "L1", "L3", nodesById)).toEqual([
      {
        localNodeId: "n1",
        localNodeName: "urls_tenant.py",
        remoteNodeId: "n4",
        remoteNodeName: "unrelated.py",
        direction: "both",
        type: "related",
      },
    ]);
  });
});
