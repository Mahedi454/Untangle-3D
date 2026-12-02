import { ModelBuilder } from './builder.js';
import { bush, fence, flowers, lamp, tree } from './kit.js';

const F = 2;

/** Windmill (2x2): wooden mill -> stone base -> painted walls and garden -> elegant mill -> royal blue-and-gold windmill. */
export function buildWindmill(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`windmill_lv${String(L).padStart(2, '0')}`, materials);
  const baseH = L >= 3 ? 0.07 : 0;
  const lowW = F * (L <= 2 ? 0.2 + 0.02 * L : 0.27 + (L >= 7 ? 0.02 : 0));
  const lowH = 0.32;
  const upW = lowW * 0.74;
  const upH = F * (L >= 7 ? 0.16 : 0.12);
  const lowMat = L <= 2 ? 'wood' : L <= 4 ? 'stone' : L <= 6 ? 'cream' : 'warmWhite';
  const upMat = L <= 4 ? 'woodLight' : L === 5 ? 'peach' : L === 6 ? 'mint' : L <= 8 ? 'cream' : 'warmWhite';
  const roofMat = L === 1 ? 'thatch' : L <= 3 ? 'woodDark' : L <= 6 ? 'redRoof' : L <= 8 ? 'orange' : 'royalBlue';
  const roofRise = F * (L >= 7 ? 0.1 : 0.085);
  const gold = L >= 9;

  if (L >= 8) tree(b, -0.8, -0.3, 0.8);
  if (L === 7) bush(b, -0.8, -0.2, 0.1);
  if (baseH) b.box(gold ? 'warmWhite' : 'stoneDark', lowW * 1.14, baseH, lowW * 1.14, 0, 0, 0);
  b.box(lowMat, lowW, lowH, lowW, 0, baseH, 0);
  const upY = baseH + lowH;
  b.box(upMat, upW, upH, upW, 0, upY, 0);
  if (L >= 5) {
    b.box(gold ? 'gold' : 'royalBlue', upW * 1.01, 0.03, upW * 1.01, 0, upY + upH * 0.78, 0);
  }
  if (L >= 7) b.box(gold ? 'gold' : 'woodLight', upW * 1.22, 0.025, upW * 1.22, 0, upY + 0.01, 0);
  const topY = upY + upH;
  b.pyramid(roofMat, upW * 1.12, roofRise, 0, topY, 0);
  if (gold) {
    const e = (upW * 1.12) / 2;
    b.beam('gold', -e, topY + 0.012, e, e, topY + 0.012, e, 0.025);
    b.beam('gold', e, topY + 0.012, e, e, topY + 0.012, -e, 0.025);
  }
  if (L >= 4) b.sphere(gold ? 'gold' : 'woodDark', gold ? 0.04 : 0.03, 0, topY + roofRise - 0.02, 0, 1, 8);

  // door and windows
  b.box('door', 0.22, lowH * 0.62, 0.05, 0, baseH, lowW / 2 + 0.01);
  if (L >= 4) {
    b.box('glass', 0.03, 0.12, lowW * 0.4, lowW / 2 + 0.005, baseH + 0.14, 0);
    b.box('glass', 0.03, 0.1, upW * 0.34, upW / 2 + 0.005, upY + upH * 0.35, 0);
  }

  // blades with cloth sails, facing +z
  const hubY = upY + upH * 0.45;
  const hubZ = upW / 2 + 0.07;
  const bl = F * (L <= 1 ? 0.13 : L <= 2 ? 0.15 : L <= 3 ? 0.17 : L <= 7 ? 0.185 : 0.215);
  const sailW = F * (L <= 1 ? 0.02 : L <= 2 ? 0.0275 : L <= 6 ? 0.035 : 0.045);
  const frame = gold ? 'gold' : 'woodDark';
  const sail = gold ? 'glass' : 'warmWhite';
  b.disc('dark', 0.06, 0.05, 0, hubY, hubZ - 0.03, 'z', 14);
  for (let i = 0; i < 4; i++) {
    const a = 0.45 + (i * Math.PI) / 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const mx = dx * bl * 0.6;
    const my = dy * bl * 0.6;
    b.boxR(frame, bl, 0.035, 0.03, mx, hubY + my, hubZ, 0, 0, a);
    // sail on one side of the blade
    const px = -dy * sailW * 0.5;
    const py = dx * sailW * 0.5;
    b.boxR(sail, bl * 0.8, sailW, 0.012, dx * bl * 0.62 + px, hubY + dy * bl * 0.62 + py, hubZ + 0.015, 0, 0, a);
    if (L >= 8) b.boxR(gold ? 'gold' : 'royalBlue', bl * 0.8, 0.012, 0.016, dx * bl * 0.62 + px, hubY + dy * bl * 0.62 + py, hubZ + 0.026, 0, 0, a);
  }
  b.disc(gold ? 'gold' : 'dark', 0.035, 0.06, 0, hubY, hubZ + 0.015, 'z', 12);

  if (L >= 5) {
    flowers(b, 0.7, 0.55, 0.2);
    flowers(b, -0.6, 0.6, 0.2);
  }
  if (L >= 6) {
    fence(b, 0.92, gold ? 'cream' : 'warmWhite');
    for (const [x, z] of [[0.45, 0.5], [0.58, 0.58]]) b.sphere('cream', 0.05, x, 0, z, 0.8, 8); // grain sacks
  }
  if (L >= 7) lamp(b, -0.36, 0.62, 0.3, gold ? 'gold' : 'yellow');
  if (L >= 8) lamp(b, 0.3, 0.72, 0.3, gold ? 'gold' : 'yellow');
  if (gold) bush(b, 0.9, 0.2, 0.11, 'hedge');
  if (L === 10) {
    b.crystal('crystal', 0.1, 0.26, 0, topY + roofRise + 0.1, 0);
    b.flag('gold', upW * 0.6, topY - 0.1, 0, 0.3, 1);
  }
  return b.build();
}
