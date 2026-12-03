import type { TriMesh } from './glb';
import { Soup, hex } from './env3d';

/**
 * Real 3D geometry for the older building types that have no generated GLB model (walls, gates, towers,
 * lamp posts, statues, the coin factory and so on). Building these as meshes puts every building in the
 * village into the same depth-ordered 3D layer, so nothing is ever drawn through a neighbour.
 * Units are tiles, x = column direction, z = row direction, y up, the footprint is centred on the origin.
 */

/** Link bits for walls: 1 north (row - 1), 2 east (col + 1), 4 south (row + 1), 8 west (col - 1). */
const ARMS: [number, number, number][] = [
  [1, 0, -1],
  [2, 1, 0],
  [4, 0, 1],
  [8, -1, 0],
];

function wallArms(s: Soup, links: number, h: number, stone: string, cap: string) {
  for (const [bit, dx, dz] of ARMS) {
    if (!(links & bit)) continue;
    const len = 0.5;
    const cx = dx * len * 0.5;
    const cz = dz * len * 0.5;
    const w = dx !== 0 ? len : 0.16;
    const d = dz !== 0 ? len : 0.16;
    s.box(cx, 0, cz, w, h, d, hex(stone));
    s.box(cx, h, cz, w + (dx !== 0 ? 0 : 0.04), 0.035, d + (dz !== 0 ? 0 : 0.04), hex(cap));
  }
}

function wall(s: Soup, level: number, links: number, gate: boolean) {
  const h = 0.2 + level * 0.06;
  const stone = level >= 3 ? '#D9DEEA' : level === 2 ? '#C3CAD9' : '#AEB6C8';
  const cap = level >= 3 ? '#F1F4FA' : '#DDE2EE';
  wallArms(s, links, h, stone, cap);
  if (gate) {
    // two stone posts with a wooden door between them
    for (const dz of [-0.2, 0.2]) {
      s.box(0, 0, dz, 0.2, h * 1.45, 0.16, hex(stone));
      s.box(0, h * 1.45, dz, 0.24, 0.04, 0.2, hex(cap));
    }
    s.box(0, 0, 0, 0.07, h * 1.1, 0.26, hex('#8A5F2E'));
    s.box(0.04, 0, 0, 0.02, h * 1.1, 0.02, hex('#5B3F1C'));
    if (level >= 3) s.sphere(0, h * 1.45 + 0.1, 0, 0.04, 0.04, 0.04, hex('#FFC857'), 6, 3);
    return;
  }
  s.box(0, 0, 0, 0.26, h * 1.2, 0.26, hex(stone));
  s.box(0, h * 1.2, 0, 0.3, 0.04, 0.3, hex(cap));
}

function guardTower(s: Soup, level: number, links: number) {
  const h = 0.55 + level * 0.12;
  const stone = '#C7CEDF';
  wallArms(s, links, 0.2 + level * 0.06, '#AEB6C8', '#DDE2EE');
  s.box(0, 0, 0, 0.42, h, 0.42, hex(stone));
  s.box(0.215, h * 0.6, 0, 0.02, 0.1, 0.16, hex('#2B3350'));
  s.box(0, h * 0.6, 0.215, 0.16, 0.1, 0.02, hex('#2B3350'));
  s.box(0, h, 0, 0.54, 0.07, 0.54, hex('#9AA5BD'));
  s.frustum(0, h + 0.07, 0, 0.36, 0, 0.26, 4, hex('#B5523B'), Math.PI / 4);
  s.box(0, h + 0.33, 0, 0.012, 0.22, 0.012, hex('#2B2B3A'));
  s.box(0.07, h + 0.43, 0, 0.13, 0.08, 0.012, hex('#FFC857'));
}

function lampPost(s: Soup, level: number) {
  const h = 0.55 + level * 0.06;
  s.frustum(0, 0, 0, 0.07, 0.07, 0.05, 8, hex('#3A3F55'));
  s.frustum(0, 0, 0, 0.022, 0.018, h, 6, hex('#3A3F55'));
  s.sphere(0, h + 0.04, 0, 0.07, 0.08, 0.07, hex('#FFE08F'), 7, 4);
  s.frustum(0, h + 0.11, 0, 0.08, 0.02, 0.05, 6, hex('#3A3F55'));
}

function statue(s: Soup, level: number) {
  const metal = level >= 3 ? '#FFC857' : '#C7CEDF';
  s.box(0, 0, 0, 0.38, 0.1, 0.38, hex('#8E97AB'));
  s.box(0, 0.1, 0, 0.26, 0.22, 0.26, hex('#B9C1D1'));
  s.frustum(0, 0.32, 0, 0.1, 0.06, 0.3, 7, hex(metal));
  s.sphere(0, 0.68, 0, 0.065, 0.07, 0.065, hex(metal), 7, 4);
  s.box(0.12, 0.5, 0, 0.12, 0.035, 0.035, hex(metal));
}

function coinFactory(s: Soup, level: number) {
  const bh = level >= 2 ? 0.4 : 0.34;
  s.box(0, 0, 0, 0.68, bh, 0.68, hex('#8FA3C4'));
  s.box(0.345, bh * 0.3, 0, 0.02, bh * 0.45, 0.38, hex('#556A92'));
  s.box(0, bh * 0.3, 0.345, 0.38, bh * 0.45, 0.02, hex('#556A92'));
  s.box(0.14, bh, -0.12, 0.16, 0.34, 0.16, hex('#B35A47'));
  s.sphere(0.14, bh + 0.42, -0.12, 0.06, 0.05, 0.06, hex('#F4F6FA'), 6, 3);
  s.sphere(0.22, bh + 0.54, -0.1, 0.045, 0.04, 0.045, hex('#F4F6FA'), 6, 3);
  s.sphere(-0.16, bh + 0.06, 0.06, 0.1, 0.05, 0.1, hex('#FFC857'), 8, 3);
  s.sphere(-0.05, bh + 0.05, 0.16, 0.08, 0.04, 0.08, hex('#F5A623'), 8, 3);
}

function crystalTower(s: Soup, level: number) {
  s.box(0, 0, 0, 0.62, 0.14, 0.62, hex('#8E97AB'));
  s.box(0, 0.14, 0, 0.36, 0.55 + level * 0.06, 0.36, hex('#DDE2EE'));
  const top = 0.69 + level * 0.06;
  s.box(0, top, 0, 0.44, 0.05, 0.44, hex('#FFC857'));
  s.sphere(0, top + 0.28, 0, 0.14, 0.26, 0.14, hex('#6FE7FF'), 4, 2);
}

function garden(s: Soup, level: number) {
  s.box(0, 0, 0, 0.88, 0.05, 0.88, hex('#2FBF7A'));
  const flowers = ['#FF6B9A', '#FFC857', '#FFFFFF', '#B58CFF'];
  const spots: [number, number][] = [
    [-0.24, -0.2],
    [0.2, -0.22],
    [-0.2, 0.22],
    [0.24, 0.2],
    [0, 0],
    [0.02, 0.3],
    [-0.3, 0.02],
  ];
  spots.slice(0, 3 + level).forEach(([x, z], i) => {
    s.sphere(x, 0.1, z, 0.11, 0.09, 0.11, hex('#1E9A60'), 6, 3);
    s.sphere(x, 0.2, z, 0.055, 0.05, 0.055, hex(flowers[i % flowers.length]), 5, 2);
  });
}

function bridge(s: Soup, level: number) {
  s.box(0, 0, 0, 0.98, 0.07, 0.56, hex(level >= 2 ? '#B07A3F' : '#8A5F2E'));
  for (let i = -3; i <= 3; i++) s.box(i * 0.14, 0.07, 0, 0.015, 0.012, 0.56, hex('#5B3F1C'));
  for (const z of [-0.27, 0.27]) {
    s.box(0, 0.07, z, 0.98, 0.05, 0.04, hex('#5B3F1C'));
    for (const x of [-0.45, 0, 0.45]) s.box(x, 0.07, z, 0.05, 0.16, 0.05, hex('#5B3F1C'));
  }
}

function castle(s: Soup, level: number, palace: boolean) {
  const stone = palace ? '#F1E6CF' : '#C7CEDF';
  const roof = palace ? '#FFC857' : '#B5523B';
  const keepH = 0.5 + level * 0.06;
  s.box(0, 0, 0, 1.1, keepH, 1.1, hex(stone));
  s.box(0, keepH, 0, 1.2, 0.07, 1.2, hex('#9AA5BD'));
  s.box(0, 0, 0.56, 0.3, 0.34, 0.03, hex('#6A4528'));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = sx * 0.62;
      const z = sz * 0.62;
      const th = keepH + 0.35;
      s.box(x, 0, z, 0.3, th, 0.3, hex(stone));
      s.frustum(x, th, z, 0.26, 0, 0.3, 4, hex(roof), Math.PI / 4);
    }
  }
  if (palace) s.sphere(0, keepH + 0.07, 0, 0.3, 0.3, 0.3, hex('#FFC857'), 9, 4);
  else s.frustum(0, keepH + 0.07, 0, 0.5, 0, 0.3, 4, hex('#3A63C8'), Math.PI / 4);
  s.box(0, keepH + 0.4, 0, 0.012, 0.3, 0.012, hex('#2B2B3A'));
  s.box(0.08, keepH + 0.58, 0, 0.15, 0.09, 0.012, hex('#FFC857'));
}

/** Types that are built from code instead of a GLB file. */
export const LEGACY_TYPES = [
  'wall',
  'gate',
  'guard_tower',
  'lamp_post',
  'statue',
  'coin_factory',
  'crystal_tower',
  'garden',
  'bridge',
  'castle',
  'royal_palace',
] as const;

export const isLegacyType = (type: string) => (LEGACY_TYPES as readonly string[]).includes(type);

export function legacyMesh(type: string, level: number, links = 0): TriMesh | null {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const s = new Soup();
  switch (type) {
    case 'wall':
      wall(s, L, links, false);
      break;
    case 'gate':
      wall(s, L, links, true);
      break;
    case 'guard_tower':
      guardTower(s, L, links);
      break;
    case 'lamp_post':
      lampPost(s, L);
      break;
    case 'statue':
      statue(s, L);
      break;
    case 'coin_factory':
      coinFactory(s, L);
      break;
    case 'crystal_tower':
      crystalTower(s, L);
      break;
    case 'garden':
      garden(s, L);
      break;
    case 'bridge':
      bridge(s, L);
      break;
    case 'castle':
      castle(s, L, false);
      break;
    case 'royal_palace':
      castle(s, L, true);
      break;
    default:
      return null;
  }
  return s.mesh();
}
