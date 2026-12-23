import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MIN_WIDTH,
  clampSidebarWidth,
  readStoredSidebarWidth,
  sidebarMaxWidth,
  stepSidebarWidth,
  widthFromPointer,
  writeStoredSidebarWidth,
} from "../utils/sidebarWidth";

interface ResizableSidebarProps {
  children: ReactNode;
}

function initialWidth(): number {
  if (typeof window === "undefined") return SIDEBAR_DEFAULT_WIDTH;
  const stored = readStoredSidebarWidth(window.localStorage);
  return clampSidebarWidth(stored ?? SIDEBAR_DEFAULT_WIDTH, window.innerWidth);
}

function initialViewportWidth(): number {
  return typeof window === "undefined" ? 1280 : window.innerWidth;
}

/**
 * Right-hand dashboard sidebar with a draggable, keyboard-accessible left
 * border. Width is clamped to [260px, 75% of the viewport], persisted in
 * localStorage, and reset to 360px on double-click.
 */
export default function ResizableSidebar({ children }: ResizableSidebarProps) {
  const [preferredWidth, setPreferredWidth] = useState(initialWidth);
  const [viewportWidth, setViewportWidth] = useState(initialViewportWidth);
  const [dragging, setDragging] = useState(false);
  const width = clampSidebarWidth(preferredWidth, viewportWidth);
  const widthRef = useRef(width);
  widthRef.current = width;

  const commitWidth = useCallback((nextWidth: number, persist: boolean) => {
    const viewport = typeof window === "undefined" ? 1280 : window.innerWidth;
    const clamped = clampSidebarWidth(nextWidth, viewport);
    setPreferredWidth(clamped);
    if (persist && typeof window !== "undefined") {
      writeStoredSidebarWidth(window.localStorage, clamped);
    }
  }, []);

  // Keep the rendered width within bounds when the window changes size, while
  // remembering the preferred width so widening the window can restore it.
  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
      setPreferredWidth(widthFromPointer(event.clientX, window.innerWidth));
    },
    [],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      setPreferredWidth(widthFromPointer(event.clientX, window.innerWidth));
    },
    [],
  );

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      event.currentTarget.releasePointerCapture(event.pointerId);
      setDragging(false);
      commitWidth(widthFromPointer(event.clientX, window.innerWidth), true);
    },
    [commitWidth],
  );

  const handlePointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      event.currentTarget.releasePointerCapture(event.pointerId);
      setDragging(false);
      commitWidth(widthRef.current, true);
    },
    [commitWidth],
  );

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const direction = event.key === "ArrowLeft" ? "left" : "right";
        commitWidth(stepSidebarWidth(width, direction, viewportWidth), true);
      } else if (event.key === "Home") {
        event.preventDefault();
        commitWidth(SIDEBAR_DEFAULT_WIDTH, true);
      }
    },
    [commitWidth, viewportWidth, width],
  );

  return (
    <aside
      style={{ width }}
      className="relative shrink-0 bg-surface border-l border-border-subtle flex flex-col min-h-0"
      data-testid="resizable-sidebar"
    >
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        aria-valuemin={SIDEBAR_MIN_WIDTH}
        aria-valuemax={sidebarMaxWidth(viewportWidth)}
        aria-valuenow={Math.round(width)}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onDoubleClick={() => commitWidth(SIDEBAR_DEFAULT_WIDTH, true)}
        onKeyDown={handleKeyDown}
        title="Drag to resize · Double-click to reset"
        data-testid="sidebar-resize-handle"
        className={`absolute left-0 top-0 bottom-0 z-20 w-1.5 -translate-x-1/2 cursor-col-resize touch-none select-none transition-colors focus:outline-none focus-visible:bg-accent/60 ${
          dragging ? "bg-accent/60" : "bg-transparent hover:bg-accent/40"
        }`}
      />
      <div className="flex-1 min-h-0 overflow-auto">{children}</div>
    </aside>
  );
}
