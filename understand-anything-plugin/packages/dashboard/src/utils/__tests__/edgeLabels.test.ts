import { describe, expect, it } from "vitest";
import {
  applyTypeEdgeLabels,
  formatEdgeLabel,
  isEdgeIncidentTo,
  showEdgeTypeLabel,
  type EdgeLabelLike,
} from "../edgeLabels";

describe("edgeLabels", () => {
  it("formats raw edge types with underscores as spaces", () => {
    expect(formatEdgeLabel("depends_on")).toBe("depends on");
    expect(formatEdgeLabel("tested_by")).toBe("tested by");
    expect(formatEdgeLabel("reads_from")).toBe("reads from");
    expect(formatEdgeLabel("imports")).toBe("imports");
    expect(formatEdgeLabel(" contains ")).toBe("contains");
  });

  it("treats only edges touching the active node as incident", () => {
    const edge = { source: "file:a.ts", target: "file:b.ts" };
    expect(isEdgeIncidentTo(edge, "file:a.ts")).toBe(true);
    expect(isEdgeIncidentTo(edge, "file:b.ts")).toBe(true);
    expect(isEdgeIncidentTo(edge, "file:c.ts")).toBe(false);
    expect(isEdgeIncidentTo(edge, null)).toBe(false);
    expect(isEdgeIncidentTo(edge, undefined)).toBe(false);
    expect(showEdgeTypeLabel(edge, "file:a.ts")).toBe(true);
    expect(showEdgeTypeLabel(edge, null)).toBe(false);
  });

  it("shows formatted type labels only on active edges and preserves other edges", () => {
    const countLabelEdge: EdgeLabelLike = {
      source: "container:one",
      target: "container:two",
      label: "3",
    };
    const typeEdges: EdgeLabelLike[] = [
      { source: "file:a.ts", target: "file:b.ts", data: { edgeType: "depends_on" } },
      { source: "file:b.ts", target: "file:c.ts", data: { edgeType: "reads_from" } },
      { source: "file:c.ts", target: "file:c.ts", data: { edgeType: "related" } },
    ];

    const withoutActive = applyTypeEdgeLabels([countLabelEdge, ...typeEdges], null);
    expect(withoutActive[0]).toBe(countLabelEdge);
    expect(withoutActive[1].label).toBeUndefined();
    expect(withoutActive[2].label).toBeUndefined();
    expect(withoutActive[3].label).toBeUndefined();
    expect("label" in withoutActive[1]).toBe(false);

    const withActive = applyTypeEdgeLabels([countLabelEdge, ...typeEdges], "file:b.ts");
    expect(withActive[0]).toBe(countLabelEdge);
    expect(withActive[1].label).toBe("depends on");
    expect(withActive[2].label).toBe("reads from");
    expect(withActive[3].label).toBeUndefined();
    // Non-label edge still carries its count label untouched.
    expect(withActive[0].label).toBe("3");

    const selfLoop = applyTypeEdgeLabels([typeEdges[2]], "file:c.ts");
    expect(selfLoop[0].label).toBe("related");
  });

  it("does not touch edges without a raw edge type and avoids needless copies", () => {
    const portalEdge: EdgeLabelLike = { source: "container:a", target: "portal:layer:2", label: "7" };
    const typed: EdgeLabelLike = { source: "a", target: "b", data: { edgeType: "calls" } };
    const hidden = applyTypeEdgeLabels([portalEdge, typed], "c");
    expect(hidden[0]).toBe(portalEdge);
    // Already unlabeled edges are reused without copying.
    expect(hidden[1]).toBe(typed);
    expect(hidden[1].label).toBeUndefined();
    expect("label" in hidden[1]).toBe(false);

    const shown = applyTypeEdgeLabels([portalEdge, typed], "a");
    expect(shown[1].label).toBe("calls");
    // Already-formatted label returns the same edge object.
    expect(applyTypeEdgeLabels(shown, "b")[1]).toBe(shown[1]);
    expect(applyTypeEdgeLabels([portalEdge], "anything")[0]).toBe(portalEdge);
  });
});
