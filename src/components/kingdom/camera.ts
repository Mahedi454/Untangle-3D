import { getBuilding, type BuildingType } from '../../constants/buildings';
import { GRID } from '../../engine/kingdomEngine';
import { modelSizeOf } from './model3d/sizes';
import {
  HEIGHT_PER_TILE_W,
  MODEL_SCALE,
  TILE_W,
  rotateTile,
  worldPoint,
  worldSize,
} from './worldMetrics';

/**
 * Camera framing for the kingdom screen. The village is drawn into a fixed world (worldSize) that
 * the screen scales and pans, so "the camera" is a zoom plus a pan. This module works out the
 * bounding box of everything the player has built and fits it into the part of the screen that the
 * HUD leaves free, so the whole kingdom is visible by default on any screen size.
 */

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface HudSafe {
  /** Safe-area insets of the device. */
  L: number;
  R: number;
  T: number;
  B: number;
}

export const MIN_ZOOM = 0.2;
/** Zoom far enough in to see detail without blowing the bitmap-scaled world up into mush. */
export const MAX_ZOOM = 4;
/** The default framing never zooms in further than this, even for a tiny kingdom. */
export const MAX_FIT_ZOOM = 1.5;

/** Width of the left and right button columns that may cover the edges of the map (dp). */
const SIDE_INSET = 44;
const PLAY_BAR = 64;
/** Fraction of the kingdom's size kept free around it. */
const MARGIN = 0.05;

/** The part of the screen (in view pixels) that is free of HUD controls. */
export function hudSafeRect(view: { w: number; h: number }, safe: HudSafe): Rect {
  const portrait = view.h > view.w;
  return {
    x0: safe.L + SIDE_INSET,
    x1: view.w - safe.R - SIDE_INSET,
    y0: safe.T + (portrait ? 122 : 64),
    y1: view.h - safe.B - PLAY_BAR - 16,
  };
}

interface PlacedBuilding {
  type: BuildingType;
  level: number;
  col: number;
  row: number;
}

/** Bounding box of the land, its cliff and fence, and every building (including its height), in world pixels. */
export function kingdomBounds(
  buildings: readonly PlacedBuilding[],
  land: number,
  rotation = 0,
): Rect {
  const off = Math.floor((GRID - land) / 2);
  const a = rotateTile(off, off, rotation);
  const b = rotateTile(off + land - 1, off + land - 1, rotation);
  const lo = [Math.min(a[0], b[0]) - 0.5, Math.min(a[1], b[1]) - 0.5];
  const hi = [Math.max(a[0], b[0]) + 0.5, Math.max(a[1], b[1]) + 0.5];
  const top = worldPoint(lo[0], lo[1]);
  const right = worldPoint(hi[0], lo[1]);
  const bottom = worldPoint(hi[0], hi[1]);
  const left = worldPoint(lo[0], hi[1]);
  const fenceH = 0.3 * HEIGHT_PER_TILE_W * TILE_W;
  const cliff = 0.45 * HEIGHT_PER_TILE_W * TILE_W;
  const r: Rect = {
    x0: left[0],
    x1: right[0],
    y0: top[1] - fenceH,
    y1: bottom[1] + cliff,
  };

  const tw = TILE_W * MODEL_SCALE;
  for (const bld of buildings) {
    const def = getBuilding(bld.type);
    const [dc, dr] = rotateTile(bld.col + (def.w - 1) / 2, bld.row + (def.h - 1) / 2, rotation);
    const [cx, cy] = worldPoint(dc, dr);
    const [sx, sy, sz] = modelSizeOf(bld.type, bld.level) ?? [def.w, def.w * 0.9, def.w];
    const half = ((sx + sz) * tw) / 4;
    r.x0 = Math.min(r.x0, cx - half);
    r.x1 = Math.max(r.x1, cx + half);
    r.y0 = Math.min(r.y0, cy - ((sx + sz) / 2) * (tw / 4) * 0.35 - sy * tw * HEIGHT_PER_TILE_W);
    r.y1 = Math.max(r.y1, cy + ((sx + sz) / 2) * (tw / 4));
  }
  return r;
}

export interface CameraFit {
  scale: number;
  panX: number;
  panY: number;
}

/**
 * Zoom and pan that place `bounds` (world pixels) in the middle of `safe` (view pixels), as large as
 * possible while leaving a margin on every side. Pan is relative to the world being centred in the view.
 */
export function fitCamera(bounds: Rect, safe: Rect, view: { w: number; h: number }): CameraFit {
  const bw = (bounds.x1 - bounds.x0) * (1 + 2 * MARGIN);
  const bh = (bounds.y1 - bounds.y0) * (1 + 2 * MARGIN);
  const sw = Math.max(1, safe.x1 - safe.x0);
  const sh = Math.max(1, safe.y1 - safe.y0);
  const scale = Math.min(MAX_FIT_ZOOM, Math.max(MIN_ZOOM, Math.min(sw / bw, sh / bh)));
  return {
    scale,
    ...panFor((bounds.x0 + bounds.x1) / 2, (bounds.y0 + bounds.y1) / 2, scale, safe, view),
  };
}

/** Pan that puts the world point (wx, wy) at the centre of `safe` for the given zoom. */
export function panFor(
  wx: number,
  wy: number,
  scale: number,
  safe: Rect,
  view: { w: number; h: number },
) {
  const { W, H } = worldSize();
  return {
    panX: (safe.x0 + safe.x1) / 2 - view.w / 2 - (wx - W / 2) * scale,
    panY: (safe.y0 + safe.y1) / 2 - view.h / 2 - (wy - H / 2) * scale,
  };
}

/** Where a world point appears on screen for a given camera (the inverse of {@link panFor}). */
export function worldToView(
  wx: number,
  wy: number,
  cam: CameraFit,
  view: { w: number; h: number },
): [number, number] {
  const { W, H } = worldSize();
  return [
    view.w / 2 + cam.panX + (wx - W / 2) * cam.scale,
    view.h / 2 + cam.panY + (wy - H / 2) * cam.scale,
  ];
}
