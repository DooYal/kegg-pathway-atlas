import {
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  MAP_ZOOM_STEP,
  clampMapOffset,
  clampMapZoom,
  fitMapScale,
  mapZoomPercent,
  type MapOffset,
  type MapSize,
} from '../lib/map-view';

export interface MapViewerElements {
  viewport: HTMLElement;
  image: HTMLImageElement;
  zoomIn: HTMLButtonElement;
  zoomOut: HTMLButtonElement;
  reset: HTMLButtonElement;
  zoomValue: HTMLOutputElement;
  error: HTMLElement;
}

export interface MapViewerController {
  setImage(src: string, alt: string): void;
  clear(): void;
  reset(): void;
}

interface DragState {
  pointerId: number;
  clientX: number;
  clientY: number;
  origin: MapOffset;
}

const KEY_PAN_STEP = 48;
const WHEEL_ZOOM_FACTOR = 1.12;

function framePadding(viewportWidth: number): number {
  return viewportWidth < 560 ? 10 : 20;
}

/**
 * A small pan/zoom controller for an unmodified SVG loaded through <img>.
 * It changes only presentation (transform), never the pathway source file.
 */
export function createMapViewer(elements: MapViewerElements): MapViewerController {
  const { viewport, image, zoomIn, zoomOut, reset, zoomValue, error } = elements;

  let naturalSize: MapSize | null = null;
  let zoom = MAP_MIN_ZOOM;
  let offset: MapOffset = { x: 0, y: 0 };
  let drag: DragState | null = null;

  function viewportSize(): MapSize {
    return { width: viewport.clientWidth, height: viewport.clientHeight };
  }

  function currentScale(size: MapSize, padding: number): number {
    if (!naturalSize) return 1;
    return fitMapScale(size, naturalSize, padding) * zoom;
  }

  function syncControls(ready: boolean): void {
    zoomIn.disabled = !ready || zoom >= MAP_MAX_ZOOM - 0.0001;
    zoomOut.disabled = !ready || zoom <= MAP_MIN_ZOOM + 0.0001;
    reset.disabled = !ready || zoom <= MAP_MIN_ZOOM + 0.0001;
    zoomValue.value = ready ? `${mapZoomPercent(zoom)}%` : '—';
    zoomValue.textContent = zoomValue.value;
    viewport.classList.toggle('is-pannable', ready && zoom > MAP_MIN_ZOOM + 0.0001);
  }

  function render(): void {
    if (!naturalSize) {
      syncControls(false);
      return;
    }
    const size = viewportSize();
    if (size.width <= 0 || size.height <= 0) return;

    const padding = framePadding(size.width);
    const scale = currentScale(size, padding);
    const scaled: MapSize = {
      width: naturalSize.width * scale,
      height: naturalSize.height * scale,
    };
    offset = clampMapOffset(offset, scaled, size, padding);
    image.style.transform = `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`;
    syncControls(true);
  }

  function setZoom(nextZoom: number): void {
    if (!naturalSize) return;
    const clamped = clampMapZoom(nextZoom);
    if (clamped === zoom) return;

    const size = viewportSize();
    if (size.width <= 0 || size.height <= 0) {
      zoom = clamped;
      syncControls(true);
      return;
    }

    // Keep the point at the viewport center stable while zooming.
    const padding = framePadding(size.width);
    const oldScale = currentScale(size, padding);
    const newScale = fitMapScale(size, naturalSize, padding) * clamped;
    if (oldScale > 0) {
      const centerX = (size.width / 2 - offset.x) / oldScale;
      const centerY = (size.height / 2 - offset.y) / oldScale;
      offset = {
        x: size.width / 2 - centerX * newScale,
        y: size.height / 2 - centerY * newScale,
      };
    }
    zoom = clamped;
    render();
  }

  function resetView(): void {
    if (!naturalSize) return;
    zoom = MAP_MIN_ZOOM;
    offset = { x: 0, y: 0 };
    render();
  }

  function finishDrag(pointerId?: number): void {
    if (!drag || (pointerId !== undefined && drag.pointerId !== pointerId)) return;
    const activePointer = drag.pointerId;
    drag = null;
    viewport.classList.remove('is-dragging');
    if (viewport.hasPointerCapture(activePointer)) {
      viewport.releasePointerCapture(activePointer);
    }
  }

  image.addEventListener('load', () => {
    if (!image.getAttribute('src')) return;
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (width <= 0 || height <= 0) {
      naturalSize = null;
      error.hidden = false;
      viewport.classList.remove('is-pannable', 'is-dragging');
      syncControls(false);
      return;
    }
    naturalSize = { width, height };
    error.hidden = true;
    zoom = MAP_MIN_ZOOM;
    offset = { x: 0, y: 0 };
    viewport.classList.remove('is-dragging');
    render();
  });

  image.addEventListener('error', () => {
    if (!image.getAttribute('src')) return;
    naturalSize = null;
    drag = null;
    viewport.classList.remove('is-pannable', 'is-dragging');
    image.style.transform = '';
    error.hidden = false;
    syncControls(false);
  });

  zoomIn.addEventListener('click', () => setZoom(zoom * MAP_ZOOM_STEP));
  zoomOut.addEventListener('click', () => setZoom(zoom / MAP_ZOOM_STEP));
  reset.addEventListener('click', resetView);

  viewport.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      setZoom(zoom * MAP_ZOOM_STEP);
      return;
    }
    if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      setZoom(zoom / MAP_ZOOM_STEP);
      return;
    }
    if (event.key === '0') {
      event.preventDefault();
      resetView();
      return;
    }
    if (!naturalSize || zoom <= MAP_MIN_ZOOM + 0.0001) return;
    const pan: Record<string, MapOffset> = {
      ArrowLeft: { x: -KEY_PAN_STEP, y: 0 },
      ArrowRight: { x: KEY_PAN_STEP, y: 0 },
      ArrowUp: { x: 0, y: -KEY_PAN_STEP },
      ArrowDown: { x: 0, y: KEY_PAN_STEP },
    };
    const delta = pan[event.key];
    if (!delta) return;
    event.preventDefault();
    offset = { x: offset.x + delta.x, y: offset.y + delta.y };
    render();
  });

  viewport.addEventListener('wheel', (event) => {
    if (!naturalSize || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    setZoom(zoom * (event.deltaY < 0 ? WHEEL_ZOOM_FACTOR : 1 / WHEEL_ZOOM_FACTOR));
  }, { passive: false });

  viewport.addEventListener('pointerdown', (event) => {
    if (!naturalSize || zoom <= MAP_MIN_ZOOM + 0.0001) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    drag = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      origin: { ...offset },
    };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-dragging');
  });

  viewport.addEventListener('pointermove', (event) => {
    if (!drag || drag.pointerId !== event.pointerId || !naturalSize) return;
    event.preventDefault();
    const size = viewportSize();
    const padding = framePadding(size.width);
    const scale = currentScale(size, padding);
    offset = clampMapOffset(
      {
        x: drag.origin.x + event.clientX - drag.clientX,
        y: drag.origin.y + event.clientY - drag.clientY,
      },
      { width: naturalSize.width * scale, height: naturalSize.height * scale },
      size,
      padding,
    );
    render();
  });

  viewport.addEventListener('pointerup', (event) => finishDrag(event.pointerId));
  viewport.addEventListener('pointercancel', (event) => finishDrag(event.pointerId));
  viewport.addEventListener('lostpointercapture', (event) => finishDrag(event.pointerId));

  new ResizeObserver(() => render()).observe(viewport);

  return {
    setImage(src: string, alt: string): void {
      naturalSize = null;
      zoom = MAP_MIN_ZOOM;
      offset = { x: 0, y: 0 };
      drag = null;
      error.hidden = true;
      viewport.classList.remove('is-pannable', 'is-dragging', 'has-error');
      image.style.transform = '';
      image.alt = alt;
      image.src = src;
      syncControls(false);
    },
    clear(): void {
      naturalSize = null;
      zoom = MAP_MIN_ZOOM;
      offset = { x: 0, y: 0 };
      drag = null;
      image.removeAttribute('src');
      image.alt = '';
      image.style.transform = '';
      error.hidden = true;
      viewport.classList.remove('is-pannable', 'is-dragging', 'has-error');
      syncControls(false);
    },
    reset: resetView,
  };
}
