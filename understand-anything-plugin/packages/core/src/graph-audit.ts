import { EdgeTypeSchema, GraphNodeSchema } from "./schema.js";

const NODE_TYPES: ReadonlySet<string> = new Set(GraphNodeSchema.shape.type.options);
const EDGE_TYPES: ReadonlySet<string> = new Set(EdgeTypeSchema.options);
// Recursion and symmetric relationships are the only edges that can meaningfully
// connect a node to itself.
const SELF_LOOP_TYPES: ReadonlySet<string> = new Set(["calls", "related", "similar_to"]);

export type GraphAuditSeverity = "error" | "warning";

export type GraphAuditCode =
  | "invalid-graph"
  | "invalid-node"
  | "unknown-node-type"
  | "duplicate-node-id"
  | "invalid-line-range"
  | "invalid-edge"
  | "unknown-edge-type"
  | "dangling-edge"
  | "duplicate-edge"
  | "self-loop"
  | "invalid-weight"
  | "invalid-layer"
  | "duplicate-layer-id"
  | "dangling-layer-node"
  | "duplicate-layer-node"
  | "dangling-container-label-node"
  | "empty-container-label"
  | "invalid-tour-step"
  | "dangling-tour-node"
  | "duplicate-tour-order"
  | "unlayered-file";

export interface GraphAuditFinding {
  severity: GraphAuditSeverity;
  code: GraphAuditCode;
  message: string;
  /** JSON-style location of the problem, e.g. `edges[3].target`. */
  path: string;
}

export interface GraphAuditReport {
  /** True when the graph has no error-level findings (warnings do not fail it). */
  ok: boolean;
  counts: {
    nodes: number;
    edges: number;
    layers: number;
    tourSteps: number;
    errors: number;
    warnings: number;
  };
  findings: GraphAuditFinding[];
}

export interface GraphAuditFormatOptions {
  title?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Audit a serialized knowledge graph for referential and structural integrity
 * without mutating or repairing it. Unlike `validateGraph`, which drops invalid
 * items and reports what it changed, this keeps every problem visible so CI and
 * `audit-graph.mjs` can fail on broken graph data.
 *
 * Errors cover things that break graph consumers: non-array collections,
 * missing/invalid node or edge records, unknown node/edge types, duplicate
 * node/layer IDs, dangling edge/layer/tour references. Warnings cover
 * suspicious but loadable data: duplicate edges, invalid line ranges or
 * weights, self-loops, duplicate tour orders, and unlayered file nodes.
 */
export function auditGraph(input: unknown): GraphAuditReport {
  const findings: GraphAuditFinding[] = [];
  const add = (
    severity: GraphAuditSeverity,
    code: GraphAuditCode,
    message: string,
    path: string,
  ) => {
    findings.push({ severity, code, message, path });
  };

  const emptyCounts = { nodes: 0, edges: 0, layers: 0, tourSteps: 0, errors: 0, warnings: 0 };
  if (!isRecord(input)) {
    add("error", "invalid-graph", "Graph must be a JSON object", "$");
    return { ok: false, counts: { ...emptyCounts, errors: 1 }, findings };
  }

  const rawNodes = Array.isArray(input.nodes) ? input.nodes : [];
  const rawEdges = Array.isArray(input.edges) ? input.edges : [];
  const rawLayers = Array.isArray(input.layers) ? input.layers : [];
  const rawTour = Array.isArray(input.tour) ? input.tour : [];
  if (!Array.isArray(input.nodes)) add("error", "invalid-graph", '"nodes" must be an array', "nodes");
  if (!Array.isArray(input.edges)) add("error", "invalid-graph", '"edges" must be an array', "edges");
  if (!Array.isArray(input.layers)) add("error", "invalid-graph", '"layers" must be an array', "layers");
  if (!Array.isArray(input.tour)) add("error", "invalid-graph", '"tour" must be an array', "tour");

  const nodeIds = new Set<string>();

  rawNodes.forEach((raw, index) => {
    const path = `nodes[${index}]`;
    if (!isRecord(raw)) {
      add("error", "invalid-node", "Node must be an object", path);
      return;
    }
    const id = typeof raw.id === "string" && raw.id.trim() !== "" ? raw.id : null;
    const label = id ?? `#${index}`;
    if (!id) add("error", "invalid-node", `Node ${label} is missing a non-empty string id`, `${path}.id`);

    const type = typeof raw.type === "string" ? raw.type : null;
    if (!type || !NODE_TYPES.has(type)) {
      add(
        "error",
        "unknown-node-type",
        `Node "${label}" has unknown type ${JSON.stringify(raw.type)}`,
        `${path}.type`,
      );
    }

    if (id) {
      if (nodeIds.has(id)) {
        add("error", "duplicate-node-id", `Duplicate node id "${id}"`, `${path}.id`);
      } else {
        nodeIds.add(id);
      }
    }

    if (raw.lineRange !== undefined) {
      const range = raw.lineRange;
      const valid =
        Array.isArray(range) &&
        range.length === 2 &&
        range.every((value) => typeof value === "number" && Number.isInteger(value)) &&
        (range[0] as number) >= 1 &&
        (range[1] as number) >= (range[0] as number);
      if (!valid) {
        add(
          "warning",
          "invalid-line-range",
          `Node "${label}" has invalid lineRange ${JSON.stringify(range)} (expected [start, end] with 1 <= start <= end)`,
          `${path}.lineRange`,
        );
      }
    }
  });

  const seenEdges = new Set<string>();
  rawEdges.forEach((raw, index) => {
    const path = `edges[${index}]`;
    if (!isRecord(raw)) {
      add("error", "invalid-edge", "Edge must be an object", path);
      return;
    }
    const source = typeof raw.source === "string" && raw.source !== "" ? raw.source : null;
    const target = typeof raw.target === "string" && raw.target !== "" ? raw.target : null;
    const type = typeof raw.type === "string" ? raw.type : null;
    const label = `${source ?? "?"} -> ${target ?? "?"}`;

    if (!source || !target) {
      add("error", "invalid-edge", `Edge ${label} is missing a non-empty string source or target`, path);
    }
    if (!type || !EDGE_TYPES.has(type)) {
      add(
        "error",
        "unknown-edge-type",
        `Edge ${label} has unknown type ${JSON.stringify(raw.type)}`,
        `${path}.type`,
      );
    }
    if (source && !nodeIds.has(source)) {
      add("error", "dangling-edge", `Edge source "${source}" does not exist in nodes`, `${path}.source`);
    }
    if (target && !nodeIds.has(target)) {
      add("error", "dangling-edge", `Edge target "${target}" does not exist in nodes`, `${path}.target`);
    }
    if (raw.weight !== undefined) {
      if (typeof raw.weight !== "number" || !Number.isFinite(raw.weight) || raw.weight < 0 || raw.weight > 1) {
        add(
          "warning",
          "invalid-weight",
          `Edge ${label} has weight ${JSON.stringify(raw.weight)} outside [0, 1]`,
          `${path}.weight`,
        );
      }
    }
    if (source && target && type) {
      const key = `${source}\u0000${target}\u0000${type}`;
      if (seenEdges.has(key)) {
        add(
          "warning",
          "duplicate-edge",
          `Duplicate ${type} edge from "${source}" to "${target}"`,
          path,
        );
      } else {
        seenEdges.add(key);
      }
      if (source === target && !SELF_LOOP_TYPES.has(type)) {
        add("warning", "self-loop", `Self-loop ${type} edge on "${source}"`, path);
      }
    }
  });

  const layerIds = new Set<string>();
  const layeredNodeIds = new Set<string>();
  rawLayers.forEach((raw, index) => {
    const path = `layers[${index}]`;
    if (!isRecord(raw)) {
      add("error", "invalid-layer", "Layer must be an object", path);
      return;
    }
    const layerId = typeof raw.id === "string" && raw.id.trim() !== "" ? raw.id : null;
    const label = layerId ?? `#${index}`;
    if (!layerId) {
      add("error", "invalid-layer", `Layer ${label} is missing a non-empty string id`, `${path}.id`);
    } else if (layerIds.has(layerId)) {
      add("error", "duplicate-layer-id", `Duplicate layer id "${layerId}"`, `${path}.id`);
    } else {
      layerIds.add(layerId);
    }

    if (!Array.isArray(raw.nodeIds)) {
      add("error", "invalid-layer", `Layer "${label}" nodeIds must be an array`, `${path}.nodeIds`);
    } else {
      const seenMembers = new Set<string>();
      raw.nodeIds.forEach((member, memberIndex) => {
        const memberPath = `${path}.nodeIds[${memberIndex}]`;
        if (typeof member !== "string") {
          add("error", "invalid-layer", `Layer "${label}" nodeIds[${memberIndex}] must be a string`, memberPath);
          return;
        }
        if (!nodeIds.has(member)) {
          add(
            "error",
            "dangling-layer-node",
            `Layer "${label}" references missing node "${member}"`,
            memberPath,
          );
        }
        if (seenMembers.has(member)) {
          add(
            "warning",
            "duplicate-layer-node",
            `Layer "${label}" lists node "${member}" more than once`,
            memberPath,
          );
        } else {
          seenMembers.add(member);
          layeredNodeIds.add(member);
        }
      });
    }

    if (raw.containerLabels !== undefined) {
      if (!Array.isArray(raw.containerLabels)) {
        add(
          "warning",
          "invalid-layer",
          `Layer "${label}" containerLabels must be an array`,
          `${path}.containerLabels`,
        );
      } else {
        raw.containerLabels.forEach((rawLabel, labelIndex) => {
          const labelPath = `${path}.containerLabels[${labelIndex}]`;
          if (!isRecord(rawLabel)) {
            add("warning", "invalid-layer", "Container label must be an object", labelPath);
            return;
          }
          const name = typeof rawLabel.name === "string" ? rawLabel.name.trim() : "";
          const ids = Array.isArray(rawLabel.nodeIds) ? rawLabel.nodeIds : null;
          if (!name || !ids || ids.length === 0) {
            add(
              "warning",
              "empty-container-label",
              `Container label ${name ? `"${name}"` : `#${labelIndex}`} in layer "${label}" needs a name and at least one node id`,
              labelPath,
            );
          }
          if (!ids) return;
          const seenLabelIds = new Set<string>();
          ids.forEach((member, memberIndex) => {
            const memberPath = `${labelPath}.nodeIds[${memberIndex}]`;
            if (typeof member !== "string") {
              add("warning", "invalid-layer", `Container label nodeIds[${memberIndex}] must be a string`, memberPath);
              return;
            }
            if (!nodeIds.has(member)) {
              add(
                "error",
                "dangling-container-label-node",
                `Container label "${name || `#${labelIndex}`}" in layer "${label}" references missing node "${member}"`,
                memberPath,
              );
            }
            if (seenLabelIds.has(member)) {
              add(
                "warning",
                "duplicate-layer-node",
                `Container label "${name || `#${labelIndex}`}" in layer "${label}" lists node "${member}" more than once`,
                memberPath,
              );
            } else {
              seenLabelIds.add(member);
            }
          });
        });
      }
    }
  });

  const tourOrders = new Set<number>();
  rawTour.forEach((raw, index) => {
    const path = `tour[${index}]`;
    if (!isRecord(raw)) {
      add("error", "invalid-tour-step", "Tour step must be an object", path);
      return;
    }
    if (typeof raw.order !== "number" || !Number.isInteger(raw.order)) {
      add("warning", "invalid-tour-step", `Tour step ${index} order must be an integer`, `${path}.order`);
    } else if (tourOrders.has(raw.order)) {
      add("warning", "duplicate-tour-order", `Tour step order ${raw.order} appears more than once`, `${path}.order`);
    } else {
      tourOrders.add(raw.order);
    }
    if (!Array.isArray(raw.nodeIds)) {
      add("error", "invalid-tour-step", `Tour step ${index} nodeIds must be an array`, `${path}.nodeIds`);
      return;
    }
    raw.nodeIds.forEach((member, memberIndex) => {
      const memberPath = `${path}.nodeIds[${memberIndex}]`;
      if (typeof member !== "string") {
        add("warning", "invalid-tour-step", `Tour step ${index} nodeIds[${memberIndex}] must be a string`, memberPath);
        return;
      }
      if (!nodeIds.has(member)) {
        add(
          "error",
          "dangling-tour-node",
          `Tour step ${index + 1} references missing node "${member}"`,
          memberPath,
        );
      }
    });
  });

  // Only warn about unlayered file nodes when the graph actually uses layers;
  // graphs without layers are valid for kinds that do not partition nodes.
  if (rawLayers.length > 0) {
    rawNodes.forEach((raw, index) => {
      if (!isRecord(raw) || raw.type !== "file") return;
      const id = typeof raw.id === "string" ? raw.id : null;
      if (id && nodeIds.has(id) && !layeredNodeIds.has(id)) {
        add(
          "warning",
          "unlayered-file",
          `File node "${id}" is not assigned to any layer`,
          `nodes[${index}]`,
        );
      }
    });
  }

  const errors = findings.filter((finding) => finding.severity === "error").length;
  const warnings = findings.length - errors;
  return {
    ok: errors === 0,
    counts: {
      nodes: rawNodes.length,
      edges: rawEdges.length,
      layers: rawLayers.length,
      tourSteps: rawTour.length,
      errors,
      warnings,
    },
    findings,
  };
}

function countLabel(count: number, singular: string): string {
  return `${count} ${singular}${count === 1 ? "" : "s"}`;
}

/** Render an audit report as markdown for CLI output, CI logs, or chat. */
export function formatGraphAuditReport(
  report: GraphAuditReport,
  options: GraphAuditFormatOptions = {},
): string {
  const lines: string[] = [];
  lines.push(`# Graph audit: ${options.title ?? "knowledge graph"}`);
  lines.push("");
  lines.push(
    `- **Status:** ${report.ok ? "OK" : "FAILED"} ` +
      `(${countLabel(report.counts.errors, "error")}, ${countLabel(report.counts.warnings, "warning")})`,
  );
  lines.push(
    `- **Contents:** ${countLabel(report.counts.nodes, "node")}, ` +
      `${countLabel(report.counts.edges, "edge")}, ` +
      `${countLabel(report.counts.layers, "layer")}, ` +
      `${countLabel(report.counts.tourSteps, "tour step")}`,
  );

  if (report.findings.length === 0) {
    lines.push("", "No integrity issues found.");
    return lines.join("\n");
  }

  for (const severity of ["error", "warning"] as const) {
    const group = report.findings.filter((finding) => finding.severity === severity);
    if (group.length === 0) continue;
    lines.push("", `## ${severity === "error" ? "Errors" : "Warnings"} (${group.length})`, "");
    for (const finding of group) {
      lines.push(`- **${finding.code}** at \`${finding.path}\`: ${finding.message}`);
    }
  }
  return lines.join("\n");
}
