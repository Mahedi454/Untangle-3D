import { ModelBuilder } from './builder.js';

/** The puzzle emblem: a tiny untangled graph (nodes joined by edges) on a tower face (+z or +x). */
function emblem(b, face, half, y, s, edgeMat) {
  const pts = [
    [-0.5, -0.3],
    [-0.1, 0.45],
    [0.5, 0.05],
    [0.1, -0.5],
  ].map(([u, v]) => [u * s, y + v * s]);
  const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]];
  const place = (u, v, depth) => (face === 'z' ? [u, v, half + depth] : [half + depth, v, u]);
  for (const [i, j] of edges) {
    const a = place(pts[i][0], pts[i][1], 0.012);
    const c = place(pts[j][0], pts[j][1], 0.012);
    b.beam(edgeMat, a[0], a[1], a[2], c[0], c[1], c[2], 0.012);
  }
  const mats = ['purple', 'pink', 'yellow', 'green'];
  pts.forEach((p, i) => {
    const q = place(p[0], p[1], 0.02);
    b.sphere(mats[i], 0.026, q[0], q[1] - 0.026, q[2], 1, 8);
  });
}

function floating(b, kind, x, y, z, s, mat) {
  if (kind % 3 === 0) b.crystal(mat, s * 1.4, s * 2.2, x, y, z);
  else if (kind % 3 === 1) b.box(mat, s * 1.4, s * 1.4, s * 1.4, x, y - s * 0.7, z, Math.PI / 4);
  else b.sphere(mat, s * 0.8, x, y - s * 0.8, z, 1, 8);
}

/** Puzzle Tower (1x1): stone tower -> glowing patterns -> stacked sections -> clock and crystals -> floating shapes and orbit rings. */
export function buildPuzzleTower(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`puzzle_tower_lv${String(L).padStart(2, '0')}`, materials);
  const baseW = L <= 2 ? 0.4 : L <= 4 ? 0.44 : 0.5;
  const n = L >= 7 ? 3 : L >= 6 ? 3 : L >= 5 ? 2 : 1;
  const secH = L <= 1 ? 0.34 : L <= 2 ? 0.4 : L <= 4 ? 0.52 : L <= 6 ? 0.28 : L <= 8 ? 0.3 : 0.32;
  const baseH = L >= 3 ? 0.05 : 0;
  const glow = L >= 7 ? 'crystal' : 'glass';
  const goldRings = L >= 5;

  if (baseH) b.box('stoneDark', baseW * (L >= 4 ? 1.4 : 1.22), baseH * (L >= 4 ? 1.5 : 1), baseW * (L >= 4 ? 1.4 : 1.22), 0, 0, 0);
  let y = baseH * (L >= 4 ? 1.5 : 1);
  const secs = [];
  for (let i = 0; i < n; i++) {
    const w = baseW * (1 - i * 0.14);
    const h = i === 0 ? secH : secH * 0.92;
    b.box(i === 0 ? 'stoneLight' : i === 1 ? 'stoneLight' : 'white', w, h, w, 0, y, 0);
    if (L >= 3) {
      // stone courses
      for (const v of [0.34, 0.68]) {
        b.box('stone', w * 1.004, 0.008, w * 1.004, 0, y + h * v, 0);
      }
    }
    if (goldRings && i > 0) b.box('gold', w * 1.07, 0.02, w * 1.07, 0, y, 0);
    secs.push({ y, w, h });
    y += h;
  }
  const top = secs[secs.length - 1];
  const topY = y;
  const roof = L >= 7 ? 'royalBlue' : L >= 3 ? 'purple' : 'royalBlue';
  b.pyramid(roof, top.w * 1.14, L >= 7 ? 0.2 : 0.17, 0, topY, 0);
  if (L >= 7) {
    const e = (top.w * 1.14) / 2;
    b.beam('gold', -e, topY + 0.01, e, e, topY + 0.01, e, 0.02);
    b.beam('gold', e, topY + 0.01, e, e, topY + 0.01, -e, 0.02);
  }
  if (L === 2) b.sphere('gold', 0.025, 0, topY + 0.17, 0, 1, 8);

  const s0 = secs[0];
  b.box('door', s0.w * 0.3, s0.h * 0.28, 0.04, 0, s0.y, s0.w / 2 + 0.01);
  if (L <= 2) {
    // simple geometric decoration
    b.box(L === 1 ? 'purple' : 'yellow', 0.1, 0.1, 0.02, 0, s0.y + s0.h * 0.5, s0.w / 2 + 0.01, Math.PI / 4);
    if (L === 2) b.sphere('pink', 0.035, s0.w / 2 + 0.02, s0.y + s0.h * 0.5 - 0.035, 0, 1, 8);
  }
  if (L >= 3) emblem(b, 'z', s0.w / 2, s0.y + s0.h * 0.5, 0.14, L >= 7 ? 'gold' : glow);
  if (L >= 4 && L < 7) emblem(b, 'x', s0.w / 2, s0.y + s0.h * 0.5, 0.12, glow);
  if (L >= 5 && secs[1]) emblem(b, 'x', secs[1].w / 2, secs[1].y + secs[1].h * 0.5, 0.11, glow);

  if (L >= 7) {
    // clock-like mechanism with gears
    const s = secs[1];
    const cy = s.y + s.h * 0.5;
    b.disc('gold', 0.085, 0.02, 0, cy, s.w / 2 + 0.012, 'z', 24);
    b.disc('white', 0.07, 0.024, 0, cy, s.w / 2 + 0.016, 'z', 24);
    b.box('dark', 0.012, 0.06, 0.01, 0, cy + 0.03, s.w / 2 + 0.03);
    b.box('dark', 0.045, 0.012, 0.01, 0.02, cy, s.w / 2 + 0.03);
    if (L === 8) emblem(b, 'z', secs[2].w / 2, secs[2].y + secs[2].h * 0.5, 0.12, 'gold');
    b.crystal('crystal', 0.07, 0.16, -top.w * 0.95, 0.09, 0.04);
    b.crystal('crystalPurple', 0.06, 0.13, top.w * 1.0, 0.08, 0.06);
    b.crystal('crystal', 0.08, L >= 9 ? 0.34 : 0.22, 0, topY + 0.2 + (L >= 9 ? 0.08 : 0), 0);
  }
  if (L >= 9) {
    floating(b, 0, -0.4, topY - 0.1, 0.1, 0.045, 'crystalPurple');
    floating(b, 1, 0.42, topY - 0.25, 0.0, 0.05, 'crystalPink');
    floating(b, 0, -0.36, topY + 0.2, -0.05, 0.04, 'gold');
    floating(b, 2, 0.34, topY + 0.32, 0.1, 0.045, 'crystal');
  }
  if (L === 10) {
    b.torus('gold', 0.36, 0.012, 0, secs[2].y + 0.1, 0, Math.PI / 2);
    b.torus('crystal', 0.26, 0.01, 0, topY - 0.02, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      b.sphere(['purple', 'pink', 'yellow', 'green', 'glass'][i], 0.025, Math.cos(a) * 0.36, secs[2].y + 0.1 - 0.025, Math.sin(a) * 0.36, 1, 8);
    }
  }
  return b.build();
}
