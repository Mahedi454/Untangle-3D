import { ModelBuilder } from './builder.js';
import { bush, lamp, tree } from './kit.js';

/** Modern House (1x1): compact box -> glass and balcony -> two storeys -> garage, pool, pergola -> luxury villa with atrium. */
export function buildModernHouse(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`modern_house_lv${String(L).padStart(2, '0')}`, materials);
  const two = L >= 5;
  const W = L <= 1 ? 0.42 : L <= 2 ? 0.46 : L <= 4 ? 0.52 : 0.56;
  const H = L <= 2 ? 0.2 : L <= 4 ? 0.24 : 0.2;
  const baseH = L >= 4 ? 0.05 : 0;
  const slabMat = L >= 9 ? 'gold' : 'slab';

  if (L >= 9) tree(b, -0.42, -0.18, 0.7);
  if (L >= 7) {
    // garage-like side structure with a roller door
    b.box('cream', 0.3, 0.13, 0.3, -0.4, 0, 0.02);
    b.box(slabMat, 0.33, 0.025, 0.33, -0.4, 0.13, 0.02);
    b.box('steel', 0.22, 0.09, 0.03, -0.4, 0, 0.18);
  }
  if (L >= 9) {
    // glass atrium (taller and crowned at level 10)
    const ah = L === 10 ? 0.34 : 0.22;
    b.box('glass', 0.26, ah, 0.26, 0.4, 0, 0.0);
    b.box(slabMat, 0.29, 0.025, 0.29, 0.4, ah, 0);
    if (L === 10) {
      b.dome('crystal', 0.12, 0.8, 0.4, ah + 0.025, 0);
      b.cylinder('gold', 0.008, 0.008, 0.1, 0.4, ah + 0.1, 0, 6);
    }
  }
  if (baseH) b.box('stoneDark', W * 1.1, baseH, W * 1.1, 0, 0, 0);
  b.box(L >= 9 ? 'warmWhite' : 'white', W, H, W, 0, baseH, 0);
  if (L >= 2) b.box('wood', 0.12 * W, H, W * 1.002, W / 2 - 0.03, baseH, 0); // wood accent strip
  let topY = baseH + H;
  if (!two) {
    b.box(slabMat, W * 1.1, 0.025, W * 1.1, 0, topY, 0);
  } else {
    b.box(L >= 9 ? 'warmWhite' : 'cream', W * 0.78, 0.17, W * 0.78, -0.04, topY, 0);
    b.box(slabMat, W * 0.86, 0.025, W * 0.86, -0.04, topY + 0.17, 0);
    topY += 0.17;
    b.box('glass', 0.03, 0.12, W * 0.55, W * 0.39 - 0.04 + 0.005, topY - 0.15, 0);
    b.box('glass', W * 0.55, 0.12, 0.03, -0.04, topY - 0.15, W * 0.39 + 0.005);
  }
  // big glass windows and the door
  b.box('glass', 0.03, H * 0.56, W * 0.76, W / 2 + 0.005, baseH + H * 0.2, 0);
  b.box('glass', W * 0.5, H * 0.56, 0.03, 0.0, baseH + H * 0.2, W / 2 + 0.005);
  b.box(L >= 9 ? 'gold' : 'dark', 0.1, H * 0.7, 0.04, -W * 0.3, baseH, W / 2 + 0.01);
  if (L >= 3 && !two) {
    b.box('sand', 0.26, 0.03, 0.2, W / 2 + 0.1, baseH + 0.07, 0.1);
    b.beam('glass', W / 2 + 0.2, baseH + 0.13, 0.0, W / 2 + 0.2, baseH + 0.13, 0.2, 0.012);
    b.beam('glass', W / 2 + 0.0, baseH + 0.13, 0.2, W / 2 + 0.2, baseH + 0.13, 0.2, 0.012);
  }
  if (L >= 6) {
    // roof terrace rail
    for (const x of [-0.2, -0.08, 0.04, 0.16]) b.box('glass', 0.012, 0.06, 0.012, x - 0.04, topY + 0.025, W * 0.43 - 0.04 + 0.04);
  }
  if (L >= 8) {
    // rooftop pergola
    for (const [x, z] of [[-0.2, -0.12], [0.12, -0.12], [-0.2, 0.14], [0.12, 0.14]]) b.cylinder('woodLight', 0.012, 0.012, 0.13, x, topY + 0.025, z, 5);
    b.boxR('woodLight', 0.34, 0.02, 0.3, -0.04, topY + 0.16, 0.01);
    // pool
    b.box('sand', 0.36, 0.02, 0.26, 0.02, 0, 0.42);
    b.box('water', 0.3, 0.012, 0.2, 0.02, 0.014, 0.42);
  }
  if (L >= 5) {
    bush(b, 0.36, 0.28, 0.06);
    bush(b, -0.3, 0.3, 0.05);
  }
  if (L >= 7) {
    lamp(b, 0.22, 0.34, 0.14, L >= 9 ? 'gold' : 'crystal');
    lamp(b, -0.26, 0.34, 0.14, L >= 9 ? 'gold' : 'crystal');
  }
  if (L === 10) {
    b.box('gold', 0.025, 0.14, 0.025, -0.1, 0, 0.6);
    b.box('gold', 0.025, 0.14, 0.025, 0.1, 0, 0.6);
    b.beam('gold', -0.1, 0.14, 0.6, 0.1, 0.14, 0.6, 0.025);
  }
  return b.build();
}
