export const SIDEBAR_DEFAULT_WIDTH = 360;
export const SIDEBAR_MIN_WIDTH = 260;
export const SIDEBAR_MAX_VIEWPORT_FRACTION = 0.75;
export const SIDEBAR_KEYBOARD_STEP = 40;
export const SIDEBAR_STORAGE_KEY = "understand-anything:sidebar-width";

/** Largest sidebar width allowed for a viewport, never below the minimum. */
export function sidebarMaxWidth(viewportWidth: number): number {
  const viewport =
    Number.isFinite(viewportWidth) && viewportWidth > 0
      ? viewportWidth
      : SIDEBAR_MIN_WIDTH;
  return Math.max(
    SIDEBAR_MIN_WIDTH,
    Math.floor(viewport * SIDEBAR_MAX_VIEWPORT_FRACTION),
  );
}

/** Clamp a requested sidebar width to the supported range for the viewport. */
export function clampSidebarWidth(width: number, viewportWidth: number): number {
  if (!Number.isFinite(width)) {
    return clampSidebarWidth(SIDEBAR_DEFAULT_WIDTH, viewportWidth);
  }
  const max = sidebarMaxWidth(viewportWidth);
  return Math.min(max, Math.max(SIDEBAR_MIN_WIDTH, Math.round(width)));
}

/** Sidebar width implied by the pointer's x-position on its left-edge handle. */
export function widthFromPointer(clientX: number, viewportWidth: number): number {
  return clampSidebarWidth(viewportWidth - clientX, viewportWidth);
}

/**
 * Keyboard resizing step. The handle is on the sidebar's left edge, so
 * ArrowLeft widens the panel and ArrowRight narrows it.
 */
export function stepSidebarWidth(
  currentWidth: number,
  direction: "left" | "right",
  viewportWidth: number,
): number {
  const delta = direction === "left" ? SIDEBAR_KEYBOARD_STEP : -SIDEBAR_KEYBOARD_STEP;
  return clampSidebarWidth(currentWidth + delta, viewportWidth);
}

/** Read a persisted width, returning null when unavailable or malformed. */
export function readStoredSidebarWidth(
  storage: Pick<Storage, "getItem"> | null | undefined,
): number | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SIDEBAR_STORAGE_KEY);
    if (raw === null || raw.trim() === "") return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.round(parsed) : null;
  } catch {
    return null;
  }
}

/** Persist the width, ignoring storage errors (private mode, quota, etc.). */
export function writeStoredSidebarWidth(
  storage: Pick<Storage, "setItem"> | null | undefined,
  width: number,
): void {
  if (!storage || !Number.isFinite(width)) return;
  try {
    storage.setItem(SIDEBAR_STORAGE_KEY, String(Math.round(width)));
  } catch {
    // Storage is an enhancement; resizing still works for this session.
  }
}
