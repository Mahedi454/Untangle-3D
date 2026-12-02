import { ModelBuilder } from './builder.js';
import { bush, chimney } from './kit.js';

const F = 2;
const BOOKS = ['red', 'royalBlue', 'yellow', 'green', 'violet'];

function bookshelf(b, half, y, w, rows = 2) {
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < 6; i++) {
      b.box(BOOKS[(i + r) % BOOKS.length], 0.02, 0.07, w / 6 - 0.006, half + 0.014, y + r * 0.1, -w / 2 + (w * (i + 0.5)) / 6);
    }
  }
}

function tower(b, x, z, dome) {
  const w = 0.3;
  const h = 0.9;
  b.box('warmWhite', w, h, w, x, 0, z);
  b.box('glass', 0.02, 0.16, w * 0.36, x + w / 2 + 0.004, h * 0.55, z);
  if (dome) {
    b.dome('gold', w * 0.62, 0.8, x, h, z);
    b.sphere('gold', 0.025, x, h + 0.18, z, 1, 8);
  } else b.pyramid('royalBlue', w * 1.16, 0.36, x, h, z);
}

/** Library (2x2): reading house with books -> stone library -> two storeys and columns -> dome and clock -> royal library with glowing dome. */
export function buildLibrary(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`library_lv${String(L).padStart(2, '0')}`, materials);
  const stone = L >= 3;
  const two = L >= 5;
  const W = F * (L <= 2 ? 0.22 : L <= 4 ? 0.27 : 0.31);
  const H = F * (L <= 2 ? 0.1 : L <= 4 ? 0.13 : 0.12);
  const baseH = stone ? 0.06 : 0;
  const wall = L >= 9 ? 'warmWhite' : stone ? 'cream' : 'wood';
  const roof = L >= 7 ? 'royalBlue' : stone ? 'redRoof' : 'woodDark';
  const upW = W * 0.9;
  const upH = 0.4;
  const rise = F * (L >= 7 ? 0.07 : 0.085);

  if (L >= 7) {
    for (const d of [-1, 1]) {
      const ww = L >= 8 ? 0.6 : 0.52;
      b.box('warmWhite', ww, 0.4, ww, d * 0.78, 0, 0.04);
      b.pyramid('royalBlue', ww * 1.1, 0.24, d * 0.78, 0.4, 0.04);
      b.box('glass', 0.02, 0.14, ww * 0.5, d * 0.78 + ww / 2 + 0.004, 0.22, 0.04);
    }
  }
  if (L >= 9) {
    tower(b, -1.15, -0.1, L === 10);
    tower(b, 1.15, -0.1, L === 10);
  }
  if (baseH) b.box('stoneDark', W * 1.1, baseH, W * 1.1, 0, 0, 0);
  b.box(wall, W, H, W, 0, baseH, 0);
  let topY = baseH + H;
  let topW = W;
  if (two) {
    b.box(L >= 9 ? 'warmWhite' : 'cream', upW, upH * 0.5, upW, 0, topY, 0);
    topY += upH * 0.5;
    topW = upW;
    b.box('glass', 0.03, 0.12, upW * 0.5, upW / 2 + 0.005, topY - 0.17, 0);
  }
  b.pyramid(roof, topW * 1.08, rise, 0, topY, 0);
  if (L >= 6) {
    const e = (topW * 1.08) / 2;
    b.beam('gold', -e, topY + 0.012, e, e, topY + 0.012, e, 0.025);
    b.beam('gold', e, topY + 0.012, e, e, topY + 0.012, -e, 0.025);
  }
  const half = W / 2;
  b.box(L >= 9 ? 'gold' : 'door', 0.24, H * 0.6, 0.05, 0, baseH, half + 0.01);
  if (L >= 3) b.box('warmWhite', 0.3, 0.04, 0.06, 0, baseH + H * 0.6, half + 0.012);
  // big window with visible bookshelves
  b.box(L >= 3 ? 'glass' : 'woodDark', 0.03, H * 0.5, W * 0.68, half + 0.005, baseH + H * 0.3, 0);
  bookshelf(b, half, baseH + H * 0.3, W * 0.6, 2);
  if (L >= 4) b.box('glass', W * 0.18, H * 0.5, 0.03, -W * 0.32, baseH + H * 0.3, half + 0.005);
  if (L >= 2 && L <= 4) {
    chimney(b, 0.14, topY + 0.1, -0.05, 1);
  }
  if (L === 2) {
    b.box('woodDark', 0.2, 0.1, 0.16, -0.5, 0, 0.2);
    BOOKS.forEach((m, i) => b.box(m, 0.02, 0.05, 0.02, -0.57 + i * 0.035, 0.1, 0.2));
  }
  if (L >= 5) {
    const cols = L >= 6 ? [-0.3, -0.17, 0.17, 0.3] : [-0.28, 0.28];
    for (const x of cols) b.cylinder('white', 0.03, 0.03, H * 0.95, x * (W / 0.6) * 1.2, baseH, half + 0.08, 10);
    b.box('gold', W * 0.8, 0.03, 0.12, 0, topY - 0.2, half + 0.05);
  }
  if (L >= 7) {
    // dome and clock
    b.cylinder('warmWhite', 0.22, 0.22, 0.08, 0, topY + 0.0, 0, 16);
    b.dome(L >= 9 ? 'crystal' : 'gold', L >= 8 ? 0.3 : 0.24, 0.85, 0, topY + 0.05, 0, 20);
    b.torus('gold', L >= 8 ? 0.3 : 0.24, 0.01, 0, topY + 0.05, 0, Math.PI / 2);
    b.cylinder('gold', 0.01, 0.01, 0.1, 0, topY + 0.05 + (L >= 8 ? 0.26 : 0.2), 0, 5);
    b.sphere('gold', 0.025, 0, topY + 0.05 + (L >= 8 ? 0.35 : 0.3), 0, 1, 8);
    b.disc('gold', 0.07, 0.02, 0, topY - 0.1, upW / 2 + 0.012, 'z', 18);
    b.disc('white', 0.057, 0.024, 0, topY - 0.1, upW / 2 + 0.016, 'z', 18);
    b.box('dark', 0.01, 0.045, 0.01, 0, topY - 0.08, upW / 2 + 0.03);
    b.box('dark', 0.035, 0.01, 0.01, 0.015, topY - 0.1, upW / 2 + 0.03);
  }
  if (L >= 8 && L < 10) b.flag('gold', 0.78, 0.46, 0.04, 0.26, 1);
  if (L === 10) {
    b.crystal('crystal', 0.12, 0.3, 0, topY + 0.05 + 0.5, 0);
    for (const d of [-1, 1]) {
      b.box('royalBlue', 0.1, 0.32, 0.012, d * 0.5, 0.18, half + 0.12);
      b.box('gold', 0.1, 0.02, 0.014, d * 0.5, 0.5, half + 0.12);
    }
  }
  if (L >= 7) {
    bush(b, -0.45, 0.62, 0.09, 'hedge');
    bush(b, 0.5, 0.66, 0.09, 'hedge');
  }
  return b.build();
}
