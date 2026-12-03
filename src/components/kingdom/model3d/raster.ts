import type { TriMesh } from './glb';
import { HEIGHT_PER_TILE_W, LIGHT, VIEW, clamp255 } from './project';

/**
 * Software rasteriser with a real depth buffer. Painter's-algorithm sorting cannot order details that
 * lie on a large wall (windows, doors, trim), so every building model is rendered here, once, into a
 * small image with per-pixel depth testing and then drawn by Skia. The geometry is the true 3D model;
 * nothing is faked with flat planes.
 */

export interface Sprite {
  width: number;
  height: number;
  /** RGBA, premultiplied (alpha is 0 or 255). */
  pixels: Uint8Array;
  /** Position of the model's ground origin inside the image, in image pixels. */
  originX: number;
  originY: number;
  /** Image pixels per world pixel. */
  pxPerUnit: number;
}

/**
 * @param tileW world pixels of one tile diamond (model scale included)
 * @param pxPerUnit image pixels per world pixel (supersampling for sharp edges when scaled down)
 */
export function rasterizeMesh(
  mesh: TriMesh,
  rotation: number,
  flip: boolean,
  tileW: number,
  pxPerUnit = 3,
): Sprite {
  const n = mesh.triangleCount;
  const hx = tileW / 2;
  const hy = tileW / 4;
  const vh = tileW * HEIGHT_PER_TILE_W;

  // transform + project every vertex
  const sx = new Float32Array(n * 3);
  const sy = new Float32Array(n * 3);
  const dz = new Float32Array(n * 3); // depth towards the viewer
  const vx = new Float32Array(n * 3);
  const vy = new Float32Array(n * 3);
  const vz = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) {
    let x = mesh.positions[i * 3];
    const y = mesh.positions[i * 3 + 1];
    let z = mesh.positions[i * 3 + 2];
    if (flip) [x, z] = [z, x];
    for (let r = 0; r < (rotation & 3); r++) [x, z] = [-z, x];
    vx[i] = x;
    vy[i] = y;
    vz[i] = z;
    sx[i] = (x - z) * hx;
    sy[i] = (x + z) * hy - y * vh;
    dz[i] = x * VIEW[0] + y * VIEW[1] + z * VIEW[2];
  }

  // keep front-facing triangles and light them
  const tris: number[] = [];
  const lit = new Float32Array(n);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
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
    if (nx * VIEW[0] + ny * VIEW[1] + nz * VIEW[2] <= 0.0001) continue;
    lit[t] = 0.72 + 0.5 * Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
    tris.push(t);
    for (let k = 0; k < 3; k++) {
      minX = Math.min(minX, sx[a + k]);
      maxX = Math.max(maxX, sx[a + k]);
      minY = Math.min(minY, sy[a + k]);
      maxY = Math.max(maxY, sy[a + k]);
    }
  }
  if (tris.length === 0)
    return { width: 1, height: 1, pixels: new Uint8Array(4), originX: 0, originY: 0, pxPerUnit };

  const pad = 2;
  const width = Math.ceil((maxX - minX) * pxPerUnit) + pad * 2;
  const height = Math.ceil((maxY - minY) * pxPerUnit) + pad * 2;
  const pixels = new Uint8Array(width * height * 4);
  const depth = new Float32Array(width * height).fill(-Infinity);
  const originX = -minX * pxPerUnit + pad;
  const originY = -minY * pxPerUnit + pad;

  for (const t of tris) {
    const a = t * 3;
    const x0 = sx[a] * pxPerUnit + originX;
    const y0 = sy[a] * pxPerUnit + originY;
    const x1 = sx[a + 1] * pxPerUnit + originX;
    const y1 = sy[a + 1] * pxPerUnit + originY;
    const x2 = sx[a + 2] * pxPerUnit + originX;
    const y2 = sy[a + 2] * pxPerUnit + originY;
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(area) < 1e-6) continue;
    const inv = 1 / area;
    const g = mesh.glow[t];
    const r = clamp255(mesh.colors[t * 3] * lit[t] + g * 90);
    const gr = clamp255(mesh.colors[t * 3 + 1] * lit[t] + g * 90);
    const bl = clamp255(mesh.colors[t * 3 + 2] * lit[t] + g * 90);
    const z0 = dz[a];
    const z1 = dz[a + 1];
    const z2 = dz[a + 2];
    const bx0 = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
    const bx1 = Math.min(width - 1, Math.ceil(Math.max(x0, x1, x2)));
    const by0 = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
    const by1 = Math.min(height - 1, Math.ceil(Math.max(y0, y1, y2)));
    const eps = -1e-4;
    for (let py = by0; py <= by1; py++) {
      const qy = py + 0.5;
      for (let px = bx0; px <= bx1; px++) {
        const qx = px + 0.5;
        const w0 = ((x1 - qx) * (y2 - qy) - (x2 - qx) * (y1 - qy)) * inv;
        const w1 = ((x2 - qx) * (y0 - qy) - (x0 - qx) * (y2 - qy)) * inv;
        const w2 = 1 - w0 - w1;
        if (w0 < eps || w1 < eps || w2 < eps) continue;
        const z = w0 * z0 + w1 * z1 + w2 * z2;
        const idx = py * width + px;
        if (z <= depth[idx]) continue;
        depth[idx] = z;
        const o = idx * 4;
        pixels[o] = r;
        pixels[o + 1] = gr;
        pixels[o + 2] = bl;
        pixels[o + 3] = 255;
      }
    }
  }
  return { width, height, pixels, originX, originY, pxPerUnit };
}
