import type { TriMesh } from './glb';

/**
 * Projects a model into the game's isometric view (2:1 diamonds, camera looking from +x +z).
 * Model x is the board column direction, model z the row direction, 1 unit = 1 tile.
 */

export interface Projected {
  /** x,y per vertex (3 per triangle), relative to the ground centre of the footprint. */
  points: Float32Array;
  /** r,g,b (0-255) per triangle, already lit. */
  colors: Uint8Array;
  triangleCount: number;
}

/** Height of one model unit relative to the tile width (true isometric: 2:1 ground, 30 degrees up). */
export const HEIGHT_PER_TILE_W = 0.612;

const LIGHT = (() => {
  const v = [0.28, 0.8, 0.52];
  const l = Math.hypot(v[0], v[1], v[2]);
  return v.map((c) => c / l);
})();
const VIEW = (() => {
  const v = [1, 0.82, 1];
  const l = Math.hypot(v[0], v[1], v[2]);
  return v.map((c) => c / l);
})();

const clamp255 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

/**
 * @param rotation view rotation in quarter turns (0-3), same convention as the world map
 * @param flip mirrored placement
 * @param tileW pixel width of one tile diamond (already including any building scale)
 */
export function projectMesh(
  mesh: TriMesh,
  rotation: number,
  flip: boolean,
  tileW: number,
): Projected {
  const n = mesh.triangleCount;
  const src = mesh.positions;
  const vx = new Float32Array(n * 3);
  const vy = new Float32Array(n * 3);
  const vz = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) {
    let x = src[i * 3];
    const y = src[i * 3 + 1];
    let z = src[i * 3 + 2];
    if (flip) [x, z] = [z, x];
    for (let r = 0; r < (rotation & 3); r++) [x, z] = [-z, x];
    vx[i] = x;
    vy[i] = y;
    vz[i] = z;
  }

  const kept: { tri: number; depth: number; light: number }[] = [];
  for (let t = 0; t < n; t++) {
    const a = t * 3;
    const b = a + 1;
    const c = a + 2;
    const ux = vx[b] - vx[a];
    const uy = vy[b] - vy[a];
    const uz = vz[b] - vz[a];
    const wx = vx[c] - vx[a];
    const wy = vy[c] - vy[a];
    const wz = vz[c] - vz[a];
    let nx = uy * wz - uz * wy;
    let ny = uz * wx - ux * wz;
    let nz = ux * wy - uy * wx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-9) continue;
    const s = (flip ? -1 : 1) / len;
    nx *= s;
    ny *= s;
    nz *= s;
    if (nx * VIEW[0] + ny * VIEW[1] + nz * VIEW[2] <= 0.0001) continue; // faces away from the camera
    const cx = (vx[a] + vx[b] + vx[c]) / 3;
    const cy = (vy[a] + vy[b] + vy[c]) / 3;
    const cz = (vz[a] + vz[b] + vz[c]) / 3;
    const lam = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
    kept.push({
      tri: t,
      depth: cx * VIEW[0] + cy * VIEW[1] + cz * VIEW[2],
      light: 0.72 + 0.5 * lam,
    });
  }
  // painter's algorithm: far triangles first
  kept.sort((p, q) => p.depth - q.depth);

  const points = new Float32Array(kept.length * 6);
  const colors = new Uint8Array(kept.length * 3);
  const hx = tileW / 2;
  const hy = tileW / 4;
  const vh = tileW * HEIGHT_PER_TILE_W;
  kept.forEach(({ tri, light }, i) => {
    for (let k = 0; k < 3; k++) {
      const v = tri * 3 + k;
      points[i * 6 + k * 2] = (vx[v] - vz[v]) * hx;
      points[i * 6 + k * 2 + 1] = (vx[v] + vz[v]) * hy - vy[v] * vh;
    }
    const g = mesh.glow[tri];
    for (let k = 0; k < 3; k++) {
      const base = mesh.colors[tri * 3 + k];
      colors[i * 3 + k] = clamp255(base * light + g * 90);
    }
  });
  return { points, colors, triangleCount: kept.length };
}
