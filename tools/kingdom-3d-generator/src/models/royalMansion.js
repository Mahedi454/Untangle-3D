import { ModelBuilder } from './builder.js';
import { bush } from './kit.js';

const F = 2;

function tower(b, x, z, h, w, dome, crystal) {
  b.box('warmWhite', w, h, w, x, 0, z);
  b.box('glass', 0.02, h * 0.18, w * 0.36, x + w / 2 + 0.004, h * 0.55, z);
  b.box(dome ? 'gold' : 'royalBlue', w * 1.02, 0.04, w * 1.02, x, h * 0.7, z);
  if (dome) {
    b.dome('gold', w * 0.66, 0.8, x, h, z);
    if (crystal) b.crystal('crystal', 0.1, 0.24, x, h + 0.36, z);
    else b.sphere('gold', 0.025, x, h + w * 0.55, z, 1, 8);
  } else {
    b.pyramid('royalBlue', w * 1.18, 0.32, x, h, z);
  }
}

/** Royal Mansion (2x2): elegant manor -> decorated roof -> wings -> columns, balcony -> towers, gardens -> royal residence. */
export function buildRoyalMansion(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`royal_mansion_lv${String(L).padStart(2, '0')}`, materials);
  const W = F * (L <= 2 ? 0.25 : L <= 4 ? 0.27 : 0.31);
  const H = F * (L <= 2 ? 0.12 : 0.14);
  const baseH = L >= 4 ? 0.06 : 0;
  const rise = F * (L <= 2 ? 0.085 : 0.1);

  if (L >= 9) {
    for (const d of [-1, 1]) {
      b.box('warmWhite', 0.5, 0.4, 0.5, d * 0.36, 0, -0.5);
      b.pyramid('royalBlue', 0.56, 0.24, d * 0.36, 0.4, -0.5);
    }
  }
  if (L >= 3) {
    for (const d of [-1, 1]) {
      const ww = F * (L <= 3 ? 0.13 : 0.16);
      b.box('warmWhite', ww, 0.4, ww, d * 0.68, 0, 0.04);
      b.pyramid('royalBlue', ww * 1.1, 0.26, d * 0.68, 0.4, 0.04);
      b.box('glass', 0.02, 0.12, ww * 0.5, d * 0.68 + ww / 2 + 0.004, 0.22, 0.04);
      if (L >= 4) b.box('stoneDark', 0.07, 0.2, 0.07, d * 0.78, 0.4, -0.02);
      if (L >= 7 && L < 9) b.box('gold', ww * 1.04, 0.04, ww * 1.04, d * 0.68, 0.38, 0.04);
    }
  }
  if (L >= 7) {
    tower(b, -0.9, -0.1, L >= 8 ? 1.0 : 0.8, L >= 8 ? 0.4 : 0.32, L >= 9, L === 10);
    tower(b, 0.9, -0.1, L >= 8 ? 1.0 : 0.8, L >= 8 ? 0.4 : 0.32, L >= 9, L === 10);
  }

  if (baseH) b.box('stoneDark', W * 1.1, baseH, W * 1.1, 0, 0, 0);
  b.box('warmWhite', W, H, W, 0, baseH, 0);
  b.pyramid('royalBlue', W * 1.1, rise, 0, baseH + H, 0);
  const half = W / 2;
  if (L >= 2) {
    const e = (W * 1.1) / 2;
    const y = baseH + H + 0.012;
    b.beam('gold', -e, y, e, e, y, e, 0.03);
    b.beam('gold', e, y, e, e, y, -e, 0.03);
    // dormer
    b.box('warmWhite', 0.16, 0.12, 0.16, -0.18, baseH + H, half * 0.2);
    b.pyramid('royalBlue', 0.18, 0.1, -0.18, baseH + H + 0.12, half * 0.2);
  }
  // entrance: dark door framed in gold, windows on both faces
  b.box('door', 0.24, H * 0.62, 0.05, 0, baseH, half + 0.01);
  b.box('gold', 0.3, 0.04, 0.06, 0, baseH + H * 0.62, half + 0.012);
  b.box('gold', 0.04, H * 0.62, 0.06, -0.13, baseH, half + 0.012);
  b.box('gold', 0.04, H * 0.62, 0.06, 0.13, baseH, half + 0.012);
  b.box('glass', 0.03, H * 0.34, W * 0.3, half + 0.005, baseH + H * 0.34, 0.0);
  b.box('glass', W * 0.18, H * 0.34, 0.03, -W * 0.32, baseH + H * 0.34, half + 0.005);
  b.box('glass', W * 0.18, H * 0.34, 0.03, W * 0.32, baseH + H * 0.34, half + 0.005);
  // columns, balcony, pediment
  if (L >= 5) {
    for (const x of [-0.26, -0.14, 0.14, 0.26].map((v) => v * (W / 0.6))) b.cylinder('white', 0.03, 0.03, H * 0.95, x * 1.4, baseH, half + 0.07, 10);
    b.box('gold', W * 0.9, 0.03, 0.12, 0, baseH + H * 0.58, half + 0.07);
  }
  if (L >= 6) {
    b.pyramid(L >= 9 ? 'gold' : 'cream', W * 0.7, 0.14, 0, baseH + H * 0.95, half + 0.09);
  }
  // royal garden
  if (L >= 7) {
    for (const [x, z] of [[-0.36, 0.78], [0.36, 0.8], [-0.62, 0.66], [0.62, 0.68]]) bush(b, x, z, 0.09, 'hedge');
  }
  if (L >= 8) {
    b.cylinder('stoneLight', 0.14, 0.14, 0.05, 0, 0, 0.82, 20);
    b.cylinder('water', 0.11, 0.11, 0.058, 0, 0, 0.82, 20);
    b.cylinder('water', 0.012, 0.012, 0.14, 0, 0.05, 0.82, 6);
  }
  if (L >= 8 && L < 10) b.flag('gold', 0, baseH + H + rise, 0, 0.3, 1);
  if (L === 10) {
    b.cylinder('dark', 0.01, 0.01, 0.12, 0, baseH + H + rise, 0, 5);
    b.crystal('crystal', 0.12, 0.3, 0, baseH + H + rise + 0.25, 0);
    for (const d of [-1, 1]) {
      b.box('royalBlue', 0.1, 0.34, 0.012, d * 0.55, 0.2, half + 0.12);
      b.box('gold', 0.1, 0.02, 0.014, d * 0.55, 0.54, half + 0.12);
    }
  }
  return b.build();
}
