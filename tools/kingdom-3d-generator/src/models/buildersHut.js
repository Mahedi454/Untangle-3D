import { ModelBuilder } from './builder.js';
import { chimney, doorOn, gear, windowOn } from './kit.js';

/** Builder's Hut (1x1): wooden hut -> chimney -> tool rack -> stone workshop -> shed -> gears -> crane -> royal HQ. */
export function buildBuildersHut(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`builders_hut_lv${String(L).padStart(2, '0')}`, materials);
  const two = L >= 9;
  const W = L >= 9 ? 0.6 : L >= 6 ? 0.56 : 0.5;
  const H = L >= 9 ? 0.2 : L >= 4 ? 0.3 : 0.24;
  const baseH = L >= 4 ? 0.05 : 0;
  const wall = L >= 9 ? 'warmWhite' : L >= 4 ? 'stone' : 'wood';
  const roof = L >= 10 ? 'gold' : L >= 9 ? 'royalBlue' : L >= 4 ? 'redRoof' : 'woodDark';

  if (baseH) b.box('stoneDark', W * 1.08, baseH, W * 1.08, 0, 0, 0);
  b.box(wall, W, H, W, 0, baseH, 0);
  let topY = baseH + H;
  let topW = W;
  if (two) {
    b.box('warmWhite', W * 0.92, 0.18, W * 0.92, 0, topY, 0);
    topY += 0.18;
    topW = W * 0.92;
    windowOn(b, 'x', topW / 2, baseH + H + 0.05, 0.1, 0.18);
  }
  b.pyramid(roof, topW * 1.12, two ? 0.16 : 0.18, 0, topY, 0);
  if (L >= 9) {
    const e = (topW * 1.12) / 2;
    const y = topY + 0.01;
    b.beam('gold', -e, y, e, e, y, e, 0.025);
    b.beam('gold', e, y, e, e, y, -e, 0.025);
  }
  doorOn(b, W / 2, H * 0.6, 0.2);
  windowOn(b, 'x', W / 2, baseH + H * 0.45, 0.1, 0.2);
  if (L >= 2) chimney(b, 0.12, topY + 0.1, -0.05, 0.9);
  if (L >= 7) chimney(b, -0.12, topY + 0.08, -0.08, 0.9);
  if (L >= 3) {
    for (let i = 0; i < 3; i++) b.box(i === 1 ? 'gold' : 'steel', 0.02, 0.14, 0.02, W / 2 + 0.02, baseH + 0.08, -0.15 + i * 0.15);
  }
  if (L >= 5) {
    b.box('woodLight', 0.2, 0.14, 0.2, -0.38, 0, 0.08);
    b.pyramid('woodDark', 0.22, 0.08, -0.38, 0.14, 0.08);
  }
  if (L >= 6) gear(b, W / 2 + 0.02, baseH + H * 0.7, 0.18, 0.045);
  if (L >= 8) {
    // crane: post, jib and a hanging load
    b.cylinder('woodDark', 0.02, 0.025, 0.62, -0.3, 0, -0.28, 6);
    b.beam('woodDark', -0.3, 0.6, -0.28, 0.12, 0.5, -0.28, 0.03);
    b.beam('dark', 0.1, 0.5, -0.28, 0.1, 0.3, -0.28, 0.008);
    if (L === 10) b.crystal('crystal', 0.1, 0.18, 0.1, 0.24, -0.28);
    else b.box('wood', 0.08, 0.07, 0.08, 0.1, 0.22, -0.28);
  }
  if (L === 10) b.flag('gold', 0, topY + 0.18, 0, 0.26, 1);
  return b.build();
}
