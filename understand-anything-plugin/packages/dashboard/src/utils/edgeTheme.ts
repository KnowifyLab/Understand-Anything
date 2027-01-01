/**
 * Theme-aware styles for graph edges, edge labels and container outlines.
 *
 * The theme engine (`themes/theme-engine.ts`) derives the `--color-edge*`
 * variables from the active preset and accent and writes them to `:root`.
 * Referencing those variables (instead of a fixed gold `rgba(...)`) is what
 * makes the theme picker restyle the graph lines.
 */
export const EDGE_STROKE = {
  /** Default and aggregated edges. */
  default: "var(--color-edge)",
  /** Expanded-container and intra-container edges. */
  medium: "var(--color-edge-medium)",
  /** Edges connected to the selected node. */
  strong: "var(--color-edge-strong)",
  /** Faded edges unrelated to the selection (also diff-mode dimming). */
  dim: "var(--color-edge-dim)",
  /** Dashed edges to portal nodes. */
  portal: "var(--color-edge-soft)",
} as const;

export const EDGE_LABEL_FILL = {
  default: "var(--color-text-secondary)",
  selected: "var(--color-accent)",
  // Mirrors the previous faint label (20% text) while following the theme's
  // muted text colour.
  dim: "color-mix(in srgb, var(--color-text-muted) 30%, transparent)",
} as const;

export const CONTAINER_BORDER = {
  /** Expanded or focused container outline. */
  active: "var(--color-edge-strong)",
  /** Resting container outline. */
  default: "var(--color-border-medium)",
} as const;
