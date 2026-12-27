export interface EdgeLabelLike {
  source: string;
  target: string;
  label?: unknown;
  data?: unknown;
}

export interface TypeLabeledEdgeData {
  /** Raw knowledge-graph edge type carried on edges that render a type label. */
  edgeType: string;
}

/** Render an edge type such as `depends_on` as readable label text. */
export function formatEdgeLabel(type: string): string {
  return type.replace(/_/g, " ").trim();
}

/** True when `nodeId` is either endpoint of the edge. */
export function isEdgeIncidentTo(
  edge: Pick<EdgeLabelLike, "source" | "target">,
  nodeId: string | null | undefined,
): boolean {
  return nodeId !== null && nodeId !== undefined && (edge.source === nodeId || edge.target === nodeId);
}

/**
 * Type labels are only readable when the graph is not crowded with them, so
 * they are shown only on edges attached to the hovered or selected node.
 */
export function showEdgeTypeLabel(
  edge: Pick<EdgeLabelLike, "source" | "target">,
  activeNodeId: string | null | undefined,
): boolean {
  return isEdgeIncidentTo(edge, activeNodeId);
}

/**
 * Apply readable type labels to edges that carry `data.edgeType`, showing the
 * label only on edges incident to `activeNodeId` and hiding it everywhere
 * else. Edges without `data.edgeType` (aggregated count labels, portal edges)
 * pass through untouched.
 */
export function applyTypeEdgeLabels<T extends EdgeLabelLike>(
  edges: readonly T[],
  activeNodeId: string | null | undefined,
): T[] {
  return edges.map((edge) => {
    const data = edge.data as Partial<TypeLabeledEdgeData> | null | undefined;
    if (!data || typeof data.edgeType !== "string") return edge;
    if (!showEdgeTypeLabel(edge, activeNodeId)) {
      if (edge.label === undefined) return edge;
      const { label: _hidden, ...rest } = edge;
      return rest as T;
    }
    const label = formatEdgeLabel(data.edgeType);
    if (edge.label === label) return edge;
    return { ...edge, label };
  });
}
