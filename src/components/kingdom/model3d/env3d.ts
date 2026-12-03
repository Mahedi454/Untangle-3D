import type { KingdomTheme } from '../../../constants/buildings';
import { getTheme } from '../../../constants/buildings';
import { shade } from '../../../constants/colors';
import { GRID } from '../../../engine/kingdomEngine';
import type { TriMesh } from './glb';
import { tileHash } from '../WorldProps';
import { rotateTile } from '../worldMetrics';

/**
 * The village environment as real 3D geometry: raised grass land with earth cliffs, low-poly trees,
 * rocks, flowers and a post-and-rail fence. Everything is built in tile units (x = column,
 * z = row, y up) and projected with the same camera as the building models, so the ground and the
 * buildings share one consistent 3D look.
 */

type V = [number, number, number];
export type RGB = [number, number, number];

export { rotateTile };

export const hex = (c: string): RGB => {
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

export class Soup {
  pos: number[] = [];
  col: number[] = [];

  /** Adds a triangle wound so that its normal points away from `center` (all solids here are convex). */
  tri(a: V, b: V, c: V, rgb: RGB, center: V) {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const wx = c[0] - a[0];
    const wy = c[1] - a[1];
    const wz = c[2] - a[2];
    const nx = uy * wz - uz * wy;
    const ny = uz * wx - ux * wz;
    const nz = ux * wy - uy * wx;
    const gx = (a[0] + b[0] + c[0]) / 3 - center[0];
    const gy = (a[1] + b[1] + c[1]) / 3 - center[1];
    const gz = (a[2] + b[2] + c[2]) / 3 - center[2];
    const flip = nx * gx + ny * gy + nz * gz < 0;
    const [p, q, r] = flip ? [a, c, b] : [a, b, c];
    this.pos.push(...p, ...q, ...r);
    this.col.push(...rgb);
  }

  box(
    cx: number,
    y0: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    rgb: RGB,
    sidesOnly = false,
  ) {
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const z0 = cz - d / 2;
    const z1 = cz + d / 2;
    const y1 = y0 + h;
    const v: V[] = [
      [x0, y0, z0],
      [x1, y0, z0],
      [x1, y0, z1],
      [x0, y0, z1],
      [x0, y1, z0],
      [x1, y1, z0],
      [x1, y1, z1],
      [x0, y1, z1],
    ];
    const f = [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ];
    const center: V = [cx, y0 + h / 2, cz];
    for (const q of sidesOnly ? f.slice(2) : f) {
      this.tri(v[q[0]], v[q[1]], v[q[2]], rgb, center);
      this.tri(v[q[0]], v[q[2]], v[q[3]], rgb, center);
    }
  }

  /** Cylinder or cone (top radius 0 makes a point). */
  frustum(
    cx: number,
    y0: number,
    cz: number,
    r0: number,
    r1: number,
    h: number,
    n: number,
    rgb: RGB,
    rot = 0,
  ) {
    const center: V = [cx, y0 + h / 2, cz];
    const ring = (r: number, y: number): V[] =>
      Array.from({ length: n }, (_, i) => {
        const a = rot + (i / n) * Math.PI * 2;
        return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r] as V;
      });
    const bottom = ring(r0, y0);
    const top = ring(r1, y0 + h);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (r1 > 0.0001) {
        this.tri(bottom[i], bottom[j], top[j], rgb, center);
        this.tri(bottom[i], top[j], top[i], rgb, center);
      } else {
        this.tri(bottom[i], bottom[j], [cx, y0 + h, cz], rgb, center);
      }
      this.tri([cx, y0, cz], bottom[i], bottom[j], rgb, center);
      if (r1 > 0.0001) this.tri([cx, y0 + h, cz], top[i], top[j], rgb, center);
    }
  }

  /** Low-poly ellipsoid. */
  sphere(
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    rgb: RGB,
    seg = 6,
    rings = 3,
  ) {
    const center: V = [cx, cy, cz];
    const pt = (i: number, k: number): V => {
      const lat = -Math.PI / 2 + (k / rings) * Math.PI;
      const lon = (i / seg) * Math.PI * 2;
      return [
        cx + Math.cos(lat) * Math.cos(lon) * rx,
        cy + Math.sin(lat) * ry,
        cz + Math.cos(lat) * Math.sin(lon) * rz,
      ];
    };
    for (let k = 0; k < rings; k++) {
      for (let i = 0; i < seg; i++) {
        const a = pt(i, k);
        const b = pt(i + 1, k);
        const c = pt(i + 1, k + 1);
        const d = pt(i, k + 1);
        if (k > 0) this.tri(a, b, c, rgb, center);
        if (k < rings - 1) this.tri(a, c, d, rgb, center);
      }
    }
  }

  mesh(): TriMesh {
    const n = this.pos.length / 9;
    return {
      positions: Float32Array.from(this.pos),
      colors: Uint8Array.from(this.col),
      glow: new Float32Array(n),
      triangleCount: n,
    };
  }
}

/** Per-theme look of the cliffs under the grass. */
const EARTH: Record<KingdomTheme, string> = {
  meadow: '#8B5E34',
  desert: '#C79B55',
  snow: '#A9BED8',
  candy: '#B8507F',
};
const CANOPY: Record<KingdomTheme, [string, string, string]> = {
  meadow: ['#2F6B21', '#33742A', '#3A8029'],
  desert: ['#AE9150', '#BDA05C', '#A58847'],
  snow: ['#2E8F6A', '#2A8460', '#34996F'],
  candy: ['#CC6C9F', '#DC82B2', '#C25A90'],
};

function tree(
  s: Soup,
  theme: KingdomTheme,
  x: number,
  z: number,
  k: number,
  v: number,
  inside: boolean,
) {
  if (theme === 'snow') {
    s.frustum(x, 0, z, 0.035 * k, 0.03 * k, 0.14 * k, 6, hex('#7A5A3E'));
    s.frustum(x, 0.1 * k, z, 0.24 * k, 0, 0.3 * k, 7, hex('#2E8F6A'));
    s.frustum(x, 0.26 * k, z, 0.18 * k, 0, 0.28 * k, 7, hex('#3AA77C'));
    s.frustum(x, 0.42 * k, z, 0.11 * k, 0, 0.22 * k, 7, hex('#F4FBFF'));
    return;
  }
  if (theme === 'desert') {
    const g = hex('#4DA05E');
    s.frustum(x, 0, z, 0.06 * k, 0.05 * k, 0.42 * k, 6, g);
    s.sphere(x, 0.42 * k, z, 0.05 * k, 0.05 * k, 0.05 * k, g, 6, 2);
    s.box(x - 0.1 * k, 0.16 * k, z, 0.1 * k, 0.05 * k, 0.05 * k, g);
    s.box(x - 0.14 * k, 0.16 * k, z, 0.05 * k, 0.17 * k, 0.05 * k, g);
    s.box(x + 0.1 * k, 0.22 * k, z, 0.1 * k, 0.05 * k, 0.05 * k, g);
    s.box(x + 0.14 * k, 0.22 * k, z, 0.05 * k, 0.15 * k, 0.05 * k, g);
    return;
  }
  if (theme === 'candy') {
    s.frustum(x, 0, z, 0.025 * k, 0.025 * k, 0.3 * k, 6, hex('#FFF3F8'));
    s.sphere(
      x,
      0.42 * k,
      z,
      0.17 * k,
      0.16 * k,
      0.17 * k,
      hex(v % 2 ? '#FF5C9D' : '#B58CFF'),
      7,
      4,
    );
    s.sphere(x, 0.42 * k, z, 0.1 * k, 0.1 * k, 0.1 * k, hex('#FFE3F0'), 6, 3);
    return;
  }
  const canopy = inside ? ['#1F9A62', '#27B070', '#2BB775'] : CANOPY[theme];
  const c0 = hex(canopy[v % 3]);
  const c1 = hex(shade(canopy[(v + 1) % 3], 0.1));
  s.frustum(x, 0, z, 0.045 * k, 0.035 * k, 0.2 * k, 6, hex('#7A5230'));
  s.sphere(x, 0.3 * k, z, 0.22 * k, 0.19 * k, 0.22 * k, c0, 7, 4);
  s.sphere(x - 0.07 * k, 0.43 * k, z + 0.04 * k, 0.14 * k, 0.12 * k, 0.14 * k, c1, 6, 3);
}

function rock(s: Soup, theme: KingdomTheme, x: number, z: number) {
  const c = hex(theme === 'snow' ? '#B7C6DE' : '#9AA5B8');
  s.sphere(x, 0.05, z, 0.14, 0.1, 0.12, c, 6, 3);
  s.sphere(
    x + 0.1,
    0.03,
    z + 0.06,
    0.07,
    0.05,
    0.06,
    hex(shade(theme === 'snow' ? '#B7C6DE' : '#9AA5B8', -0.12)),
    5,
    2,
  );
}

function flowers(s: Soup, x: number, z: number) {
  const colors = ['#FF6B9A', '#FFC857', '#FFFFFF'];
  [-0.14, 0.02, 0.15].forEach((dx, i) => {
    const px = x + dx;
    const pz = z + (i % 2 ? 0.07 : -0.06);
    s.frustum(px, 0, pz, 0.008, 0.008, 0.09, 4, hex('#3F9B3A'));
    s.sphere(px, 0.11, pz, 0.04, 0.035, 0.04, hex(colors[i]), 5, 2);
  });
}

function fence(s: Soup, x0: number, z0: number, x1: number, z1: number) {
  const wood = hex('#B07A3F');
  const dark = hex('#6B4A22');
  const cap = hex('#C99A5B');
  const post = (x: number, z: number) => {
    s.box(x, 0, z, 0.06, 0.26, 0.06, dark);
    s.box(x, 0.26, z, 0.08, 0.025, 0.08, cap);
  };
  const steps = Math.round(Math.max(x1 - x0, z1 - z0) * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    post(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
  }
  const along = x1 - x0 > 0;
  const len = Math.max(x1 - x0, z1 - z0);
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  for (const y of [0.1, 0.19]) {
    if (along) s.box(mx, y, mz, len, 0.03, 0.025, wood);
    else s.box(mx, y, mz, 0.025, 0.03, len, wood);
  }
}

/** A small tuft of grass blades. */
function tuft(s: Soup, theme: KingdomTheme, x: number, z: number) {
  if (theme === 'snow' || theme === 'candy') return;
  const c = hex(theme === 'desert' ? '#B59A55' : '#5DAE3C');
  for (const [dx, dz, hh] of [
    [-0.03, 0, 0.1],
    [0.02, 0.02, 0.13],
    [0.04, -0.02, 0.08],
  ] as const) {
    s.frustum(x + dx, 0, z + dz, 0.018, 0, hh, 3, c);
  }
}

export interface EnvMeshes {
  /** The raised land (drawn first). */
  ground: TriMesh;
  /** Trees, rocks, flowers and the fence (depth sorted together). */
  props: TriMesh;
  /** Soft ground shadows (tile coordinates and radius) for trees, rocks and the like. */
  shadows: { x: number; z: number; r: number }[];
}

/** Builds the 3D environment for a theme and land size, in display (rotated) tile coordinates. */
export function buildEnvironment(
  themeId: KingdomTheme,
  land: number,
  occupied: Set<string>,
  rotation: number,
): EnvMeshes {
  const theme = getTheme(themeId);
  const off = Math.floor((GRID - land) / 2);
  const RING = 2;
  const ground = new Soup();
  const props = new Soup();
  const shadows: EnvMeshes['shadows'] = [];
  const earth = hex(EARTH[themeId]);
  const earthDark = hex(shade(EARTH[themeId], -0.12));

  const unlockedAt = (c: number, r: number) =>
    c >= off && c < off + land && r >= off && r < off + land;

  for (let c = -RING; c < GRID + RING; c++) {
    for (let r = -RING; r < GRID + RING; r++) {
      const [dc, dr] = rotateTile(c, r, rotation);
      const h = tileHash(c + 40, r + 40);
      if (unlockedAt(c, r)) {
        const base = (c + r) % 2 === 0 ? theme.tileA : theme.tileB;
        const top = hex(shade(base, (((h * 17) % 9) - 4) / 120)); // subtle patchy variation
        ground.box(dc, -0.04, dr, 1, 0.04, 1, top);
        if (!occupied.has(`${c},${r}`) && h >= 14 && h < 40)
          tuft(props, themeId, dc + (((h * 7) % 10) - 5) / 14, dr + (((h * 11) % 10) - 5) / 14);
        if (!occupied.has(`${c},${r}`) && h < 14) {
          if (h < 6) {
            tree(props, themeId, dc, dr, 0.7, h, true);
            shadows.push({ x: dc + 0.04, z: dr + 0.04, r: 0.2 });
          } else if (h < 10) {
            rock(props, themeId, dc, dr);
            shadows.push({ x: dc + 0.03, z: dr + 0.03, r: 0.15 });
          } else flowers(props, dc, dr);
        }
      } else if (
        h < (c >= 0 && r >= 0 && c < GRID && r < GRID ? 78 : 88) &&
        !(c >= off - 1 && c <= off + land && r >= off - 1 && r <= off + land) // keep a clear ring around the fence
      ) {
        const jx = (((h * 37) % 100) / 100 - 0.5) * 0.35;
        const jz = (((h * 53) % 100) / 100 - 0.5) * 0.35;
        const k = 0.8 + ((h * 7) % 10) / 50;
        tree(props, themeId, dc + jx, dr + jz, k, h, false);
        shadows.push({ x: dc + jx + 0.05, z: dr + jz + 0.05, r: 0.25 * k });
      }
    }
  }

  // earth skirt: a slightly larger, darker slab under the whole land so the cliffs show on every side
  const lo = rotateTile(off, off, rotation);
  const hi = rotateTile(off + land - 1, off + land - 1, rotation);
  const minX = Math.min(lo[0], hi[0]) - 0.5;
  const maxX = Math.max(lo[0], hi[0]) + 0.5;
  const minZ = Math.min(lo[1], hi[1]) - 0.5;
  const maxZ = Math.max(lo[1], hi[1]) + 0.5;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  ground.box(cx, -0.36, cz, maxX - minX, 0.32, maxZ - minZ, earth, true);
  ground.box(cx, -0.42, cz, maxX - minX + 0.12, 0.08, maxZ - minZ + 0.12, earthDark, true);

  fence(props, minX, minZ, maxX, minZ);
  fence(props, maxX, minZ, maxX, maxZ);
  fence(props, minX, maxZ, maxX, maxZ);
  fence(props, minX, minZ, minX, maxZ);

  return { ground: ground.mesh(), props: props.mesh(), shadows };
}
