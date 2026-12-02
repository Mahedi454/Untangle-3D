import { ModelBuilder } from './builder.js';
import { bush, chimney, doorOn, fence, flowers, lamp, tree, windowOn } from './kit.js';

/** Small House (1x1): wooden cottage -> stone and chimney -> painted walls and garden -> two storeys -> premium residence. */
export function buildSmallHouse(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`small_house_lv${String(L).padStart(2, '0')}`, materials);
  const two = L >= 7;
  const W = L <= 1 ? 0.4 : L <= 2 ? 0.44 : L <= 3 ? 0.48 : L <= 6 ? 0.54 : 0.56;
  const H = L <= 2 ? 0.17 : L <= 4 ? 0.22 : two ? 0.2 : 0.26;
  const baseH = L >= 3 ? 0.045 : 0;
  const wall = L <= 2 ? 'woodLight' : L <= 4 ? 'woodLight' : L === 5 ? 'peach' : L === 6 ? 'mint' : 'warmWhite';
  const roof = L === 1 ? 'thatch' : L === 2 ? 'woodDark' : L <= 4 ? 'redRoof' : L <= 6 ? 'teal' : L === 7 ? 'orange' : L === 8 ? 'glass' : 'royalBlue';

  if (L >= 9) tree(b, -0.4, -0.2, 0.7);
  if (baseH) b.box('stoneDark', W * 1.08, baseH, W * 1.08, 0, 0, 0);
  b.box(wall, W, H, W, 0, baseH, 0);
  if (L >= 3 && L <= 4) b.box('stoneDark', W * 1.01, H * 0.38, W * 1.01, 0, baseH, 0);
  let topY = baseH + H;
  let topW = W;
  if (two) {
    b.box(L >= 9 ? 'warmWhite' : 'cream', W * 0.88, 0.17, W * 0.88, 0, topY, 0);
    topY += 0.17;
    topW = W * 0.88;
    windowOn(b, 'x', topW / 2, topY - 0.12, 0.1, 0.2);
    // balcony
    b.box(L >= 9 ? 'gold' : 'wood', 0.24, 0.025, 0.1, 0, topY - 0.17, topW / 2 + 0.05);
    b.beam(L >= 9 ? 'gold' : 'wood', -0.12, topY - 0.1, topW / 2 + 0.1, 0.12, topY - 0.1, topW / 2 + 0.1, 0.014);
  }
  b.pyramid(roof, topW * 1.12, two ? 0.17 : 0.18, 0, topY, 0);
  if (L >= 9) {
    const e = (topW * 1.12) / 2;
    b.beam('gold', -e, topY + 0.01, e, e, topY + 0.01, e, 0.022);
    b.beam('gold', e, topY + 0.01, e, e, topY + 0.01, -e, 0.022);
    b.sphere('gold', 0.025, 0, topY + 0.17, 0, 1, 8);
  }
  doorOn(b, W / 2, H * 0.62, 0.17, L >= 10 ? 'gold' : 'door');
  if (L >= 2) windowOn(b, 'x', W / 2, baseH + H * 0.4, 0.1, 0.2);
  if (L >= 3) {
    b.box('wood', 0.03, 0.12, 0.03, W / 2 + 0.02, baseH + H * 0.34, -0.12);
    b.box('wood', 0.03, 0.12, 0.03, W / 2 + 0.02, baseH + H * 0.34, 0.12);
    chimney(b, 0.1, topY + 0.1, -0.05, 0.9);
  }
  if (L >= 4) windowOn(b, 'z', W / 2, baseH + H * 0.4, 0.1, 0.14, -0.15);
  if (L >= 5) flowers(b, -0.3, 0.3, 0.12);
  if (L >= 7) flowers(b, 0.28, 0.32, 0.14);
  if (L >= 8) flowers(b, 0, 0.42, 0.14);
  if (L >= 6) fence(b, 0.46, L >= 9 ? 'cream' : 'warmWhite');
  if (L >= 6 && L < 9) bush(b, -0.38, -0.2, 0.07);
  if (L >= 9) tree(b, 0.44, 0.2, 0.55);
  if (L === 10) {
    b.box('gold', 0.025, 0.14, 0.025, -0.1, 0, 0.42);
    b.box('gold', 0.025, 0.14, 0.025, 0.1, 0, 0.42);
    b.beam('gold', -0.1, 0.14, 0.42, 0.1, 0.14, 0.42, 0.025);
    lamp(b, -0.2, 0.4, 0.14);
    lamp(b, 0.2, 0.42, 0.14);
    b.box('gold', 0.02, 0.12, 0.03, -W * 0.42, topY - 0.12, topW / 2 + 0.01);
    b.box('gold', 0.02, 0.12, 0.03, W * 0.1, topY - 0.12, topW / 2 + 0.01);
  }
  return b.build();
}
