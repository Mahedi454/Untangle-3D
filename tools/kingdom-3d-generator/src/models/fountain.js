import { ModelBuilder } from './builder.js';
import { flowers, lamp } from './kit.js';

/** A basin: stone (or gold) wall ring with blue water inside. */
function basin(b, r, y, depth, rim) {
  b.cylinder(rim, r, r, depth, 0, y, 0, 20);
  b.cylinder('water', r * 0.86, r * 0.86, depth + 0.012, 0, y, 0, 20);
}

/** A falling stream approximated by a short curved chain of thin beams. */
function stream(b, x1, y1, z1, x2, y2, z2, lift) {
  const steps = 4;
  let px = x1;
  let py = y1;
  let pz = z1;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const z = z1 + (z2 - z1) * t;
    const y = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * lift;
    b.beam('water', px, py, pz, x, y, z, 0.012);
    px = x;
    py = y;
    pz = z;
  }
}

/** Fountain (1x1): small stone fountain -> tiers -> gold and flowers -> streams and statues -> crystal centrepiece. */
export function buildFountain(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`fountain_lv${String(L).padStart(2, '0')}`, materials);
  const gold = L >= 5;
  const rim = gold ? 'gold' : 'stoneLight';
  const lowR = L <= 1 ? 0.32 : L <= 2 ? 0.38 : L <= 6 ? 0.42 : L === 7 ? 0.45 : 0.5;
  const tiers = L <= 2 ? 1 : L <= 8 ? 2 : 3;
  const plinth = L >= 4 ? 0.04 : 0;

  if (plinth) b.box('stoneDark', lowR * 2.3, plinth, lowR * 2.3, 0, 0, 0);
  const baseY = plinth;
  basin(b, lowR, baseY, 0.1, rim);

  const upperR = lowR * 0.5;
  const upperY = baseY + 0.2;
  const topR = upperR * 0.55;
  const topY = upperY + 0.18;

  let jetFrom = baseY + 0.1;
  if (tiers >= 2) {
    b.cylinder('stoneDark', 0.03, 0.04, upperY - baseY, 0, baseY, 0, 10);
    basin(b, upperR, upperY, 0.07, rim);
    jetFrom = upperY + 0.07;
  } else {
    b.cylinder('stoneDark', 0.025, 0.03, 0.12, 0, baseY + 0.05, 0, 8);
    jetFrom = baseY + 0.17;
  }
  if (tiers >= 3) {
    b.cylinder('stoneDark', 0.022, 0.03, topY - upperY, 0, upperY, 0, 8);
    basin(b, topR, topY, 0.05, 'gold');
    jetFrom = topY + 0.05;
  }
  const jetH = L <= 1 ? 0.14 : 0.22;
  b.cylinder('water', 0.014, 0.022, jetH, 0, jetFrom, 0, 8);
  b.sphere('white', 0.03, 0, jetFrom + jetH - 0.01, 0, 1, 8);

  if (L >= 5) {
    flowers(b, -lowR * 1.15, 0.05, 0.16);
    flowers(b, lowR * 1.15, 0.08, 0.16);
  }
  if (L >= 6) {
    flowers(b, 0, lowR * 0.9 + 0.1, 0.16);
    lamp(b, -lowR * 1.45, 0.1, 0.18);
    lamp(b, lowR * 1.45, 0.14, 0.18);
  }
  if (L >= 7) {
    // streams spilling from the upper basin into the lower one
    const n = L >= 8 ? 7 : 3;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      stream(b, Math.cos(a) * upperR * 0.8, upperY + 0.07, Math.sin(a) * upperR * 0.8, Math.cos(a) * lowR * 0.78, baseY + 0.1, Math.sin(a) * lowR * 0.78, 0.07);
    }
    // scalloped gold bumps on the rim
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      b.sphere('gold', 0.022, Math.cos(a) * lowR, baseY + 0.1, Math.sin(a) * lowR, 1, 6);
    }
  }
  if (L >= 7) {
    const spots = L >= 8 ? [0, 1, 2, 3] : [1];
    for (const i of spots) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const sx = Math.cos(a) * lowR * 0.98;
      const sz = Math.sin(a) * lowR * 0.98;
      b.box('stoneLight', 0.07, 0.05, 0.07, sx, baseY + 0.1, sz);
      b.cylinder('gold', 0.015, 0.02, 0.09, sx, baseY + 0.15, sz, 8);
      b.sphere('gold', 0.02, sx, baseY + 0.24, sz, 1, 8);
    }
  }
  if (L >= 9) {
    b.crystal('crystal', 0.09, 0.14, -lowR * 0.86, baseY + 0.18, 0.08);
    b.crystal('crystalPurple', 0.09, 0.14, lowR * 0.86, baseY + 0.18, 0.08);
  }
  if (L === 10) {
    b.crystal('crystal', 0.12, 0.3, 0, jetFrom + 0.2, 0);
    b.torus('gold', lowR * 0.6, 0.008, 0, jetFrom + 0.05, 0, Math.PI / 2);
  }
  return b.build();
}
