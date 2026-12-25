import { describe, expect, it } from 'vitest';
import {
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  clampMapOffset,
  clampMapZoom,
  fitMapScale,
  mapZoomPercent,
} from '../../src/lib/map-view';

describe('open-map viewer geometry', () => {
  it('clamps zoom to the supported range and reports a fit-relative percentage', () => {
    expect(clampMapZoom(0.2)).toBe(MAP_MIN_ZOOM);
    expect(clampMapZoom(9)).toBe(MAP_MAX_ZOOM);
    expect(clampMapZoom(Number.NaN)).toBe(MAP_MIN_ZOOM);
    expect(mapZoomPercent(1)).toBe(100);
    expect(mapZoomPercent(1.25)).toBe(125);
    expect(mapZoomPercent(0)).toBe(100);
  });

  it('fits a large map without trimming the padded viewport', () => {
    expect(
      fitMapScale({ width: 1000, height: 600 }, { width: 1600, height: 800 }, 20),
    ).toBeCloseTo(0.6);
    expect(
      fitMapScale({ width: 1000, height: 600 }, { width: 2000, height: 2000 }, 20),
    ).toBeCloseTo(0.28);
  });

  it('never enlarges a map smaller than the viewport', () => {
    expect(fitMapScale({ width: 1000, height: 600 }, { width: 200, height: 100 }, 20)).toBe(1);
    expect(fitMapScale({ width: 1000, height: 600 }, { width: 0, height: 100 }, 20)).toBe(1);
  });

  it('centers a map that fits inside the padded viewport', () => {
    expect(
      clampMapOffset({ x: -999, y: 999 }, { width: 500, height: 400 }, { width: 1000, height: 600 }, 20),
    ).toEqual({ x: 250, y: 100 });
  });

  it('keeps both edges of a zoomed map reachable while panning', () => {
    const viewport = { width: 1000, height: 600 };
    const scaled = { width: 2000, height: 1200 };
    expect(clampMapOffset({ x: 0, y: 0 }, scaled, viewport, 20)).toEqual({ x: 0, y: 0 });
    expect(clampMapOffset({ x: -5000, y: 5000 }, scaled, viewport, 20)).toEqual({
      x: -1020,
      y: 20,
    });
    expect(clampMapOffset({ x: 100, y: -100 }, scaled, viewport, 20)).toEqual({
      x: 20,
      y: -100,
    });
  });

  it('returns a safe origin for a hidden viewport', () => {
    expect(
      clampMapOffset({ x: 50, y: 50 }, { width: 2000, height: 1200 }, { width: 0, height: 0 }, 20),
    ).toEqual({ x: 0, y: 0 });
  });
});
