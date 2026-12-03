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

export const LIGHT = (() => {
  const v = [0.28, 0.8, 0.52];
  const l = Math.hypot(v[0], v[1], v[2]);
  return v.map((c) => c / l);
})();
export const VIEW = (() => {
  const v = [1, 0.82, 1];
  const l = Math.hypot(v[0], v[1], v[2]);
  return v.map((c) => c / l);
})();

export const clamp255 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

/**
 * @param rotation view rotation in quarter turns (0-3), same convention as the world map
 * @param flip mirrored placement
 * @param maxEdge triangles with a longer edge (in tiles) are split before depth sorting
 * @param tileW pixel width of one tile diamond (already including any building scale)
 */
export function projectMesh(
  mesh: TriMesh,
  rotation: number,
  flip: boolean,
  tileW: number,
  maxEdge = 0.22,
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

  interface Piece {
    /** x,y,z of the three corners (model space after rotation/mirror). */
    p: number[];
    tri: number;
    light: number;
    depth: number;
  }
  const kept: Piece[] = [];

  const push = (p: number[], tri: number, light: number) => {
    kept.push({
      p,
      tri,
      light,
      depth:
        ((p[0] + p[3] + p[6]) * VIEW[0] +
          (p[1] + p[4] + p[7]) * VIEW[1] +
          (p[2] + p[5] + p[8]) * VIEW[2]) /
        3,
    });
  };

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
    const lam = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
    const light = 0.72 + 0.5 * lam;

    // Split big triangles so that depth sorting works per small piece: without this, doors, windows
    // and other details lying on a large wall would be sorted behind the wall itself.
    const stack: number[][] = [[vx[a], vy[a], vz[a], vx[b], vy[b], vz[b], vx[c], vy[c], vz[c]]];
    while (stack.length) {
      const q = stack.pop() as number[];
      let longest = 0;
      let at = 0;
      for (let k = 0; k < 3; k++) {
        const j = (k + 1) % 3;
        const d = Math.hypot(
          q[k * 3] - q[j * 3],
          q[k * 3 + 1] - q[j * 3 + 1],
          q[k * 3 + 2] - q[j * 3 + 2],
        );
        if (d > longest) {
          longest = d;
          at = k;
        }
      }
      if (longest <= maxEdge || kept.length > 60000) {
        push(q, t, light);
        continue;
      }
      const j = (at + 1) % 3;
      const o = (at + 2) % 3;
      const m = [
        (q[at * 3] + q[j * 3]) / 2,
        (q[at * 3 + 1] + q[j * 3 + 1]) / 2,
        (q[at * 3 + 2] + q[j * 3 + 2]) / 2,
      ];
      const P = (k: number) => [q[k * 3], q[k * 3 + 1], q[k * 3 + 2]];
      stack.push([...P(at), ...m, ...P(o)], [...m, ...P(j), ...P(o)]);
    }
  }
  // painter's algorithm: far pieces first
  kept.sort((p, q) => p.depth - q.depth);

  const points = new Float32Array(kept.length * 6);
  const colors = new Uint8Array(kept.length * 3);
  const hx = tileW / 2;
  const hy = tileW / 4;
  const vh = tileW * HEIGHT_PER_TILE_W;
  kept.forEach(({ p, tri, light }, i) => {
    for (let k = 0; k < 3; k++) {
      const x = p[k * 3];
      const y = p[k * 3 + 1];
      const z = p[k * 3 + 2];
      points[i * 6 + k * 2] = (x - z) * hx;
      points[i * 6 + k * 2 + 1] = (x + z) * hy - y * vh;
    }
    const g = mesh.glow[tri];
    for (let k = 0; k < 3; k++) {
      const base = mesh.colors[tri * 3 + k];
      colors[i * 3 + k] = clamp255(base * light + g * 90);
    }
  });
  return { points, colors, triangleCount: kept.length };
}
