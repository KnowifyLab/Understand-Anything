import { memo, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Handle, Position, useNodeId, useReactFlow } from "@xyflow/react";
import type { NodeProps, Node } from "@xyflow/react";
import { getLayerColor } from "./LayerLegend";
import type { CrossLayerEdgeDetail } from "../utils/edgeAggregation";

export interface PortalNodeData extends Record<string, unknown> {
  targetLayerId: string;
  targetLayerName: string;
  connectionCount: number;
  layerColorIndex: number;
  onNavigate: (layerId: string) => void;
  /** Exact source ↔ target node pairs crossing into targetLayerId. */
  crossEdges?: CrossLayerEdgeDetail[];
  /** Jumps to a node (switching layers and expanding containers as needed). */
  onSelectNode?: (nodeId: string) => void;
}

export type PortalFlowNode = Node<PortalNodeData, "portal">;

function EdgeListContent({
  edges,
  visibleEdges,
  filterText,
  setFilterText,
  accentColor,
  onJump,
  maxHeightClass,
}: {
  edges: CrossLayerEdgeDetail[];
  visibleEdges: CrossLayerEdgeDetail[];
  filterText: string;
  setFilterText: (value: string) => void;
  accentColor: string;
  onJump: (nodeId: string) => void;
  maxHeightClass: string;
}) {
  return (
    <>
      {edges.length > 6 && (
        <div className="px-2.5 py-2 border-b border-border-subtle shrink-0">
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter nodes, edge type, or description..."
            className="w-full rounded border border-border-subtle bg-root/70 px-2 py-1 text-[11px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
          />
        </div>
      )}
      <div className={`${maxHeightClass} overflow-y-auto divide-y divide-border-subtle/60`}>
        {visibleEdges.length === 0 ? (
          <div className="px-3 py-3 text-[11px] text-text-muted">
            No matching connections.
          </div>
        ) : (
          visibleEdges.map((edge, idx) => (
            <div
              key={`${edge.localNodeId}-${edge.type}-${edge.remoteNodeId}-${edge.direction}-${idx}`}
              className="px-3 py-2 text-[11px] hover:bg-root/40 transition-colors"
            >
              <div className="flex items-center gap-1.5 flex-wrap leading-snug">
                <button
                  type="button"
                  className="text-text-primary hover:text-accent hover:underline font-medium text-left break-words"
                  title={`Jump to ${edge.localNodeName} (${edge.localNodeId})`}
                  onClick={() => onJump(edge.localNodeId)}
                >
                  {edge.localNodeName}
                </button>
                <span className="text-[10px] text-text-muted shrink-0">
                  {edge.direction === "both" ? "↔" : edge.direction === "out" ? "→" : "←"}
                </span>
                <span className="rounded bg-root/80 border border-border-subtle px-1.5 py-0.5 text-[9px] text-gold shrink-0">
                  {edge.type}
                </span>
                <span className="text-[10px] text-text-muted shrink-0">
                  {edge.direction === "both" ? "↔" : edge.direction === "out" ? "→" : "←"}
                </span>
                <button
                  type="button"
                  className="hover:text-accent hover:underline font-medium text-left break-words"
                  style={{ color: accentColor }}
                  title={`Jump to ${edge.remoteNodeName} (${edge.remoteNodeId})`}
                  onClick={() => onJump(edge.remoteNodeId)}
                >
                  {edge.remoteNodeName}
                </button>
              </div>
              {edge.description && (
                <div className="mt-0.5 text-[10px] text-text-muted break-words">
                  {edge.description}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
}

function PortalNode({
  data,
}: NodeProps<PortalFlowNode>) {
  const color = getLayerColor(data.layerColorIndex);
  const nodeId = useNodeId();
  const { setNodes } = useReactFlow();
  const [expanded, setExpanded] = useState(false);
  const [poppedOut, setPoppedOut] = useState(false);
  const [filterText, setFilterText] = useState("");

  const crossEdges = data.crossEdges ?? [];
  const hasDetails = crossEdges.length > 0 && Boolean(data.onSelectNode);

  const visibleEdges = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return crossEdges;
    return crossEdges.filter(
      (edge) =>
        edge.localNodeName.toLowerCase().includes(q) ||
        edge.remoteNodeName.toLowerCase().includes(q) ||
        edge.type.toLowerCase().includes(q) ||
        (edge.description ?? "").toLowerCase().includes(q),
    );
  }, [crossEdges, filterText]);

  const closePopOut = () => {
    setPoppedOut(false);
    setFilterText("");
  };

  useEffect(() => {
    if (!poppedOut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closePopOut();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [poppedOut]);

  const handleToggleExpanded = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const nextExpanded = !expanded;
    setExpanded(nextExpanded);
    if (!nextExpanded) setFilterText("");
    if (nodeId) {
      const nextZ = nextExpanded ? 40 : 0;
      setNodes((nodes) => {
        const target = nodes.find((n) => n.id === nodeId);
        if (!target || (target.zIndex ?? 0) === nextZ) return nodes;
        return nodes.map((n) => (n.id === nodeId ? { ...n, zIndex: nextZ } : n));
      });
    }
  };

  const handlePopOut = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setPoppedOut(true);
  };

  const handleJump = (nodeId: string) => {
    setPoppedOut(false);
    setFilterText("");
    data.onSelectNode?.(nodeId);
  };

  const modal =
    poppedOut && hasDetails && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-root/70 backdrop-blur-sm p-4"
            onClick={(e) => {
              e.stopPropagation();
              closePopOut();
            }}
          >
            <div
              className="w-full max-w-2xl max-h-[80vh] flex flex-col rounded-xl border border-border-subtle bg-elevated shadow-2xl overflow-hidden text-left"
              role="dialog"
              aria-modal="true"
              aria-label={`Connections to ${data.targetLayerName}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border-subtle shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color.label }}
                  />
                  <h3 className="text-sm font-medium text-text-primary truncate">
                    Connections ↔ {data.targetLayerName}
                  </h3>
                  <span className="text-xs text-text-muted shrink-0">
                    ({visibleEdges.length}
                    {visibleEdges.length !== crossEdges.length ? ` / ${crossEdges.length}` : ""})
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    className="rounded border border-border-subtle px-2 py-1 text-[11px] text-text-secondary hover:text-text-primary hover:border-accent transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPoppedOut(false);
                      data.onNavigate(data.targetLayerId);
                    }}
                  >
                    Open layer →
                  </button>
                  <button
                    type="button"
                    className="text-text-muted hover:text-text-primary text-lg leading-none px-1"
                    aria-label="Close connections modal"
                    onClick={(e) => {
                      e.stopPropagation();
                      closePopOut();
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
              <EdgeListContent
                edges={crossEdges}
                visibleEdges={visibleEdges}
                filterText={filterText}
                setFilterText={setFilterText}
                accentColor={color.label}
                onJump={handleJump}
                maxHeightClass="flex-1"
              />
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div
        className={`relative rounded-lg bg-elevated/90 cursor-pointer transition-all duration-200 hover:bg-elevated ${expanded ? "z-50 shadow-2xl" : ""}`}
        style={{
          width: expanded ? 320 : 220,
          border: `2px dashed ${color.border}`,
          boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
        }}
        onClick={() => data.onNavigate(data.targetLayerId)}
      >
        <Handle
          type="target"
          position={Position.Top}
          className="!bg-text-muted !w-2 !h-2"
        />

        <div className="px-3 py-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="inline-block w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: color.label }}
              />
              <span className="text-sm text-text-primary truncate">
                {data.targetLayerName}
              </span>
            </div>
            <span className="text-text-muted ml-2 shrink-0">→</span>
          </div>

          {hasDetails ? (
            <div className="mt-1 pl-4 flex items-center justify-between gap-2">
              <button
                type="button"
                className="nodrag nopan text-[10px] text-text-muted hover:text-accent transition-colors flex items-center gap-1 underline decoration-dotted underline-offset-2"
                aria-expanded={expanded}
                aria-label={`Inspect ${data.connectionCount} cross-layer connection${data.connectionCount !== 1 ? "s" : ""} to ${data.targetLayerName}`}
                onClick={handleToggleExpanded}
              >
                <span>
                  {data.connectionCount} connection{data.connectionCount !== 1 ? "s" : ""}
                </span>
                <span className="text-[9px]">{expanded ? "▲" : "▼"}</span>
              </button>
              <button
                type="button"
                className="nodrag nopan text-[10px] text-text-muted hover:text-accent transition-colors px-1"
                title="Open in full modal (for zoomed-out view)"
                aria-label={`Pop out connections to ${data.targetLayerName}`}
                onClick={handlePopOut}
              >
                ⤢
              </button>
            </div>
          ) : (
            <div className="text-[10px] text-text-muted mt-1 pl-4">
              {data.connectionCount} connection{data.connectionCount !== 1 ? "s" : ""}
            </div>
          )}
        </div>

        {/* Inline multi-expand drawer — multiple portals can stay open at once! */}
        {expanded && hasDetails && (
          <div
            className="nodrag nopan nowheel border-t border-border-subtle bg-elevated/95 rounded-b-lg cursor-default text-left"
            role="region"
            aria-label={`Connections to ${data.targetLayerName}`}
            onClick={(e) => e.stopPropagation()}
          >
            <EdgeListContent
              edges={crossEdges}
              visibleEdges={visibleEdges}
              filterText={filterText}
              setFilterText={setFilterText}
              accentColor={color.label}
              onJump={handleJump}
              maxHeightClass="max-h-60"
            />
          </div>
        )}

        <Handle
          type="source"
          position={Position.Bottom}
          className="!bg-text-muted !w-2 !h-2"
        />
      </div>
      {modal}
    </>
  );
}

export default memo(PortalNode);
