import type {
  EdgeType,
  GraphEdge,
  GraphNode,
  KnowledgeGraph,
} from "@understand-anything/core";
import { GraphIndex } from "@understand-anything/core/graph-index";

export interface ShortestPathOptions {
  /**
   * Follow edge direction (including `backward` and `bidirectional` semantics).
   * Defaults to false: edges are traversed in either direction.
   */
  directed?: boolean;
  /** Maximum number of hops to explore. Defaults to 8. */
  maxDepth?: number;
  /** Restrict traversal to these edge types. */
  edgeTypes?: EdgeType[];
}

export interface GraphPathStep {
  node: GraphNode;
  /** Edge connecting the previous step to this node; null for the first step. */
  edge: GraphEdge | null;
  /** True when this step traverses its edge from stored target to stored source. */
  reversed: boolean;
}

export interface GraphPath {
  from: GraphNode;
  to: GraphNode;
  steps: GraphPathStep[];
  /** Number of edges in the path. */
  length: number;
  directed: boolean;
}

export interface ShortestPathResult {
  from: GraphNode;
  to: GraphNode;
  path: GraphPath | null;
  /** True when the search stopped at maxDepth with reachable nodes unexplored. */
  depthLimited: boolean;
  /** Number of nodes visited during the breadth-first search. */
  visited: number;
}

interface PreviousStep {
  parentId: string;
  edge: GraphEdge;
  reversed: boolean;
}

/**
 * Breadth-first shortest path between two graph nodes.
 *
 * Returns null when either endpoint is not present in the graph. The search
 * is deterministic: within a level, edges are explored in graph order.
 */
export function findShortestPath(
  graph: KnowledgeGraph,
  fromId: string,
  toId: string,
  options: ShortestPathOptions = {},
  index = new GraphIndex(graph),
): ShortestPathResult | null {
  index.assertGraph(graph);
  const from = index.nodes.get(fromId);
  const to = index.nodes.get(toId);
  if (!from || !to) return null;

  const directed = options.directed ?? false;
  const maxDepth = options.maxDepth ?? 8;
  if (!Number.isSafeInteger(maxDepth) || maxDepth < 0) {
    throw new RangeError("maxDepth must be a non-negative integer");
  }
  const edgeTypes = options.edgeTypes ? new Set<EdgeType>(options.edgeTypes) : null;

  if (fromId === toId) {
    return {
      from,
      to,
      path: {
        from,
        to,
        steps: [{ node: from, edge: null, reversed: false }],
        length: 0,
        directed,
      },
      depthLimited: false,
      visited: 1,
    };
  }

  const previous = new Map<string, PreviousStep>();
  const visited = new Set<string>([fromId]);
  let frontier: string[] = [fromId];
  let depth = 0;
  let depthLimited = false;

  const buildPath = (): GraphPath => {
    const steps: GraphPathStep[] = [];
    let currentId = toId;
    for (;;) {
      const node = index.nodes.get(currentId)!;
      const link = previous.get(currentId);
      if (!link) {
        steps.push({ node, edge: null, reversed: false });
        break;
      }
      steps.push({ node, edge: link.edge, reversed: link.reversed });
      currentId = link.parentId;
    }
    steps.reverse();
    return { from, to, steps, length: steps.length - 1, directed };
  };

  while (frontier.length > 0) {
    if (depth >= maxDepth) {
      depthLimited = true;
      break;
    }
    const nextFrontier: string[] = [];
    for (const currentId of frontier) {
      for (const edge of index.incidentEdges([currentId])) {
        if (edgeTypes && !edgeTypes.has(edge.type)) continue;
        const direction = edge.direction ?? "forward";
        const forwardAllowed = !directed || direction !== "backward";
        const backwardAllowed = !directed || direction !== "forward";
        const moves: Array<{ neighborId: string; reversed: boolean }> = [];
        if (edge.source === currentId && edge.target !== currentId && forwardAllowed) {
          moves.push({ neighborId: edge.target, reversed: false });
        }
        if (edge.target === currentId && edge.source !== currentId && backwardAllowed) {
          moves.push({ neighborId: edge.source, reversed: true });
        }
        for (const { neighborId, reversed } of moves) {
          if (visited.has(neighborId) || !index.nodes.has(neighborId)) continue;
          visited.add(neighborId);
          previous.set(neighborId, { parentId: currentId, edge, reversed });
          if (neighborId === toId) {
            return {
              from,
              to,
              path: buildPath(),
              depthLimited: false,
              visited: visited.size,
            };
          }
          nextFrontier.push(neighborId);
        }
      }
    }
    frontier = nextFrontier;
    depth++;
  }

  return { from, to, path: null, depthLimited, visited: visited.size };
}

function nodeLabel(node: GraphNode): string {
  return `**${node.name}** (\`${node.id}\`, ${node.type})`;
}

/** Format a found path as markdown context for an agent or human reader. */
export function formatGraphPath(path: GraphPath): string {
  const lines: string[] = [];
  lines.push(`# Path: ${path.from.name} → ${path.to.name}`);
  lines.push("");
  lines.push(
    `**Length:** ${path.length} ${path.length === 1 ? "hop" : "hops"} ` +
      `(${path.directed ? "directed" : "undirected"} traversal)`,
  );
  lines.push("");
  lines.push(`**From:** ${nodeLabel(path.from)} — ${path.from.summary}`);
  lines.push(`**To:** ${nodeLabel(path.to)} — ${path.to.summary}`);
  lines.push("");
  lines.push("## Steps");
  lines.push("");

  path.steps.forEach((step, index) => {
    const summary = step.node.summary ? ` — ${step.node.summary}` : "";
    lines.push(`${index + 1}. ${nodeLabel(step.node)}${summary}`);

    const next = path.steps[index + 1];
    if (!next?.edge) return;
    const edge = next.edge;
    const direction = edge.direction ?? "forward";
    const details = [`${direction}`, `weight ${edge.weight}`];
    const traversal = next.reversed ? ", traversed target → source" : "";
    const description = edge.description ? ` — ${edge.description}` : "";
    lines.push(
      `   ↳ \`${edge.type}\` (${details.join(", ")}${traversal})${description}`,
    );
  });

  return lines.join("\n");
}
