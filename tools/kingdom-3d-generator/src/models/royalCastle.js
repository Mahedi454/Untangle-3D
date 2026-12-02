import { ModelBuilder } from './builder.js';
import { bush, tree } from './kit.js';

const F = 3;

function tower(b, x, z, h, w, dome, crystal, flag) {
  b.box('warmWhite', w, h, w, x, 0, z);
  b.box('glass', 0.025, h * 0.14, w * 0.36, x + w / 2 + 0.005, h * 0.5, z);
  b.box(dome ? 'gold' : 'royalBlue', w * 1.02, 0.04, w * 1.02, x, h * 0.72, z);
  if (dome) {
    b.dome('gold', w * 0.66, 0.85, x, h, z);
    if (crystal) b.crystal('crystal', 0.13, 0.36, x, h + 0.38, z);
    else b.sphere('gold', 0.03, x, h + w * 0.58, z, 1, 8);
  } else {
    b.pyramid('royalBlue', w * 1.2, h > 0.8 ? 0.42 : 0.3, x, h, z);
    if (crystal) b.crystal('crystal', 0.1, 0.3, x, h + (h > 0.8 ? 0.55 : 0.43), z);
    else if (flag) b.flag('gold', x, h + (h > 0.8 ? 0.42 : 0.3), z, 0.3, 1);
  }
}

/** Royal Castle (3x3): stone keep -> towers and wings -> gold trim and flags -> domes, staircase, gardens -> crystal-crowned royal castle. */
export function buildRoyalCastle(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`royal_castle_lv${String(L).padStart(2, '0')}`, materials);
  const keepW = F * (L <= 2 ? 0.12 : L <= 4 ? 0.133 : 0.147);
  const keepH = F * (L <= 2 ? 0.1 : L <= 4 ? 0.11 : L <= 6 ? 0.125 : L <= 8 ? 0.14 : 0.15);
  const baseH = L >= 3 ? 0.06 : 0;
  const half = keepW / 2;

  if (L >= 7) {
    for (const [x, z] of [[-1.28, 0.9], [1.28, 0.95]]) bush(b, x, z, 0.08, 'hedge');
    tree(b, -1.38, 0.3, 0.55);
    tree(b, 1.4, 0.35, 0.55);
  }
  if (L >= 9) {
    tower(b, -0.45, -0.4, 0.95, 0.26, true, L === 10, false);
    tower(b, 0.45, -0.4, 0.95, 0.26, true, L === 10, false);
  }
  if (L >= 4 && L < 9) tower(b, 0, -0.38, L >= 7 ? 1.0 : 0.72, 0.28, L >= 7, false, L < 7);
  if (L >= 5) {
    for (const d of [-1, 1]) {
      const wh = L >= 7 ? 0.5 : 0.42;
      b.box('warmWhite', 0.7, wh, 0.5, d * 0.85, 0, 0.07);
      b.pyramid('royalBlue', 0.76, 0.3, d * 0.85, wh, 0.07);
      b.box('glass', 0.025, 0.14, 0.22, d * 0.85 + 0.36, wh * 0.5, 0.07);
      b.box('gold', 0.74, 0.04, 0.54, d * 0.85, wh - 0.02, 0.07);
    }
  }
  if (L >= 2) tower(b, -(L >= 3 ? 0.75 : 0.62), -0.05, L >= 7 ? 1.15 : 0.82, 0.3, L >= 7, L === 10, L >= 5 && L < 7);
  if (L >= 3) tower(b, 0.75, -0.05, L >= 7 ? 1.15 : 0.82, 0.3, L >= 7, L === 10, L >= 5 && L < 7);
  if (L >= 6) {
    tower(b, -1.2, 0.2, 0.7, 0.24, L >= 9, L === 10, L < 9);
    tower(b, 1.2, 0.2, 0.7, 0.24, L >= 9, L === 10, L < 9);
  }

  // staircase: two steps from level 4, a grand four-step staircase from level 7
  if (L >= 4) {
    const steps = L >= 7 ? 4 : 2;
    for (let i = 0; i < steps; i++) b.box(i % 2 ? 'paving' : 'sand', 0.9 - i * 0.12, 0.03, 0.2, 0, i * 0.03, half + 0.15 + (steps - i) * 0.12);
  }
  // central keep with a grand entrance
  if (baseH) b.box('stoneDark', keepW * 1.1, baseH, keepW * 1.1, 0, 0, 0);
  b.box('warmWhite', keepW, keepH, keepW, 0, baseH, 0);
  let topY = baseH + keepH;
  if (L >= 8) {
    b.box('warmWhite', keepW * 0.8, 0.36, keepW * 0.8, 0, topY, 0);
    b.box('glass', 0.025, 0.14, keepW * 0.4, keepW * 0.4 + 0.005, topY + 0.16, 0);
    topY += 0.36;
    b.dome('gold', 0.3, 0.8, 0, topY, 0, 18);
    b.sphere('gold', 0.03, 0, topY + 0.28, 0, 1, 8);
  } else {
    b.pyramid('royalBlue', keepW * 1.1, F * (L <= 2 ? 0.05 : 0.06), 0, topY, 0);
    if (L >= 5) {
      const e = (keepW * 1.1) / 2;
      b.beam('gold', -e, topY + 0.012, e, e, topY + 0.012, e, 0.03);
      b.beam('gold', e, topY + 0.012, e, e, topY + 0.012, -e, 0.03);
    }
    if (L <= 6 && L !== 4) b.flag('gold', 0, topY + F * (L <= 2 ? 0.05 : 0.06), 0, 0.3, 1);
  }
  b.box(L >= 9 ? 'gold' : 'door', 0.3, keepH * 0.64, 0.06, 0, baseH, half + 0.01);
  if (L >= 4) b.box('gold', 0.36, 0.05, 0.07, 0, baseH + keepH * 0.64, half + 0.012);
  b.box('glass', 0.03, keepH * 0.3, keepW * 0.5, half + 0.005, baseH + keepH * 0.4, 0);
  if (L >= 5) {
    for (const x of [-0.16, -0.09, 0.09, 0.16].map((v) => v * (keepW / 0.44) * 1.4)) b.cylinder('white', 0.028, 0.028, keepH * 0.95, x, baseH, half + 0.08, 10);
    b.box('gold', keepW * 0.9, 0.03, 0.12, 0, baseH + keepH * 0.6, half + 0.07);
  }
  if (L === 10) {
    b.crystal('crystal', 0.2, 0.6, 0, topY + 0.55, 0);
    b.sphere('crystal', 0.12, 0, topY + 0.28, 0, 1, 10);
    for (const d of [-1, 1]) {
      b.box('royalBlue', 0.12, 0.42, 0.014, d * 0.3, 0.1, half + 0.14);
      b.box('gold', 0.12, 0.025, 0.016, d * 0.3, 0.52, half + 0.14);
    }
  }
  return b.build();
}
