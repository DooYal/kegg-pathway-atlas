export interface MapSize {
  width: number;
  height: number;
}

export interface MapOffset {
  x: number;
  y: number;
}

export const MAP_MIN_ZOOM = 1;
export const MAP_MAX_ZOOM = 4;
export const MAP_ZOOM_STEP = 1.25;

/** Keep zoom within the range offered by the in-site viewer. */
export function clampMapZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return MAP_MIN_ZOOM;
  return Math.min(MAP_MAX_ZOOM, Math.max(MAP_MIN_ZOOM, zoom));
}

/** The displayed percentage is relative to the fit-to-window view. */
export function mapZoomPercent(zoom: number): number {
  return Math.round(clampMapZoom(zoom) * 100);
}

/** Scale an image to fit inside the viewport without enlarging small maps. */
export function fitMapScale(viewport: MapSize, image: MapSize, padding = 0): number {
  const availableWidth = Math.max(0, viewport.width - padding * 2);
  const availableHeight = Math.max(0, viewport.height - padding * 2);
  if (
    image.width <= 0 ||
    image.height <= 0 ||
    availableWidth <= 0 ||
    availableHeight <= 0
  ) {
    return 1;
  }
  return Math.min(availableWidth / image.width, availableHeight / image.height, 1);
}

function clampAxis(
  value: number,
  scaledSize: number,
  viewportSize: number,
  padding: number,
): number {
  const available = Math.max(0, viewportSize - padding * 2);
  if (scaledSize <= available) {
    return padding + (available - scaledSize) / 2;
  }
  return Math.min(padding, Math.max(viewportSize - padding - scaledSize, value));
}

/**
 * Keep a zoomed map reachable: center it while it fits, otherwise keep its
 * edges inside the padded viewport so it cannot be dragged completely away.
 */
export function clampMapOffset(
  offset: MapOffset,
  scaled: MapSize,
  viewport: MapSize,
  padding = 0,
): MapOffset {
  if (viewport.width <= 0 || viewport.height <= 0) return { x: 0, y: 0 };
  return {
    x: clampAxis(offset.x, scaled.width, viewport.width, padding),
    y: clampAxis(offset.y, scaled.height, viewport.height, padding),
  };
}
