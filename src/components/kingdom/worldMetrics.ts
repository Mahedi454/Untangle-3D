import { GRID } from '../../engine/kingdomEngine';

/** Pixel width of one tile diamond at zoom 1. */
export const TILE_W = 64;
export const TILE_H = TILE_W / 2;
/** Buildings are drawn a little smaller than their tile so they sit inside the grid and stay readable. */
export const BUILDING_SCALE = 0.8;
/** Scale of the 3D models: one model unit is one tile, drawn at this fraction of a tile diamond. */
export const MODEL_SCALE = 0.95;
/** Extra rows/columns of forest drawn around the 15x15 board. */
export const RING = 2;
/** Height of one model unit relative to the tile width (true isometric: 2:1 ground, 30 degrees up). */
export const HEIGHT_PER_TILE_W = 0.612;

/** The map is much taller than the board so there is forest above and below, never bare ground. */
export function worldSize(): { W: number; H: number } {
  const n = GRID + RING * 2;
  return { W: n * TILE_W, H: 1100 };
}

export type Rot = 0 | 1 | 2 | 3;

/** World pixel position of a board tile (col,row may be fractional), for the default view. */
export function worldPoint(col: number, row: number): [number, number] {
  const { W, H } = worldSize();
  return [W / 2 + (col - row) * (TILE_W / 2), H / 2 + (col + row - (GRID - 1)) * (TILE_H / 2)];
}

/** Turns board coordinates (may be outside the board) for the view rotation (quarter turns). */
export function rotateTile(c: number, r: number, rotation: number): [number, number] {
  const N = GRID;
  switch (rotation & 3) {
    case 1:
      return [N - 1 - r, c];
    case 2:
      return [N - 1 - c, N - 1 - r];
    case 3:
      return [r, N - 1 - c];
    default:
      return [c, r];
  }
}
