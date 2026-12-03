import { ModelBuilder } from './builder.js';
import { coin, doorOn } from './kit.js';

const F = 2;
const id2 = (name, L) => `${name}_lv${String(L).padStart(2, '0')}`;
const clamp = (level) => Math.min(10, Math.max(1, Math.floor(level)));

/** A rocky hill: a stone block topped with a pyramid. */
function hill(b, mat, w, h, rise, y = 0) {
  b.box(mat, w, h, w, 0, y, 0);
  b.pyramid(mat, w * 0.98, rise, 0, y + h, 0);
  // a second, smaller peak and a few boulders break up the plain pyramid silhouette
  b.pyramid(mat, w * 0.5, rise * 0.75, -w * 0.22, y + h + rise * 0.12, -w * 0.2);
  for (const [bx, bz, r] of [[-0.46, 0.2, 0.11], [0.42, -0.3, 0.13], [-0.3, -0.42, 0.1], [0.46, 0.34, 0.09]]) {
    b.sphere(mat, r * (w / 1.2), bx * w, y + h * 0.35, bz * w, 0.75, 7);
  }
}

function cart(b, x, z, load) {
  b.box('woodLight', 0.2, 0.1, 0.14, x, 0.04, z);
  b.box(load, 0.18, 0.04, 0.12, x, 0.12, z);
  for (const dx of [-0.07, 0.07]) for (const dz of [-0.08, 0.08]) b.disc('dark', 0.035, 0.02, x + dx, 0.035, z + dz, 'z', 10);
  b.beam('dark', x - 0.2, 0.01, z - 0.07, x + 0.25, 0.01, z - 0.07, 0.012);
  b.beam('dark', x - 0.2, 0.01, z + 0.07, x + 0.25, 0.01, z + 0.07, 0.012);
}

/** Coin Mine (2x2): wooden entrance -> cart -> stone arch -> beams -> gold -> derrick -> conveyor -> complex -> royal -> glowing gold mine. */
export function buildCoinMine(level, materials) {
  const L = clamp(level);
  const b = new ModelBuilder(id2('coin_mine', L), materials);
  const w = F * Math.min(0.84, 0.5 + 0.04 * (L - 1));
  const rock = L >= 10 ? 'rockGold' : L >= 5 ? 'rockWarm' : L >= 3 ? 'rockGrey' : 'rock';
  const gold = L >= 5;
  hill(b, rock, w, 0.3, 0.3 + 0.02 * L);

  // entrance on +z
  const half = w / 2;
  b.box('dark', 0.4, 0.26, 0.06, 0, 0, half + 0.005);
  if (L <= 2) {
    b.box('wood', 0.04, 0.28, 0.07, -0.22, 0, half + 0.01);
    b.box('wood', 0.04, 0.28, 0.07, 0.22, 0, half + 0.01);
    b.box('woodLight', 0.48, 0.04, 0.07, 0, 0.26, half + 0.01);
  } else {
    const m = gold ? 'gold' : 'stoneLight';
    b.box(m, 0.05, 0.3, 0.08, -0.24, 0, half + 0.012);
    b.box(m, 0.05, 0.3, 0.08, 0.24, 0, half + 0.012);
    b.box(m, 0.53, 0.05, 0.08, 0, 0.28, half + 0.012);
  }
  if (L >= 4 && L < 9) {
    b.beam('wood', -0.18, 0.02, half + 0.07, 0.18, 0.28, half + 0.07, 0.03);
    b.beam('wood', 0.18, 0.02, half + 0.07, -0.18, 0.28, half + 0.07, 0.03);
  }
  if (L >= 2) cart(b, L >= 7 ? -0.5 : 0.5, half + 0.3, L >= 5 ? 'gold' : 'rock');
  if (L >= 5) for (const [x, z] of [[-0.2, 0.14], [-0.1, 0.2], [-0.28, 0.1]]) coin(b, x + (L >= 7 ? 0.5 : 0), 0.05, half + z + 0.2, 0.05);
  if (L >= 6) {
    // derrick
    b.cylinder('woodDark', 0.025, 0.03, 0.8, -0.62, 0, -0.1, 6);
    b.cylinder('woodDark', 0.025, 0.03, 0.8, -0.42, 0, -0.18, 6);
    b.beam('woodDark', -0.62, 0.78, -0.1, -0.42, 0.78, -0.18, 0.04);
    b.disc('steel', 0.08, 0.03, -0.52, 0.8, -0.14, 'z', 14);
  }
  if (L >= 7) {
    // conveyor with gold crates
    b.boxR('slab', 0.7, 0.04, 0.12, 0.7, 0.14, half + 0.18, 0, -0.35, 0);
    for (const t of [0.5, 0.7, 0.9]) b.box('gold', 0.07, 0.06, 0.07, t, 0.17, half + 0.1 + (t - 0.5) * 0.45);
  }
  if (L >= 8) {
    // shed (blue and gold from level 9)
    b.box('warmWhite', 0.34, 0.26, 0.34, 0.78, 0, -0.1);
    b.pyramid(L >= 9 ? 'royalBlue' : 'redRoof', 0.38, 0.17, 0.78, 0.26, -0.1);
    if (L >= 9) b.flag('gold', 0.78, 0.43, -0.1, 0.3, 1);
  }
  if (L >= 9) {
    b.cylinder('gold', 0.04, 0.045, 0.3, -0.34, 0, half + 0.25, 10);
    b.cylinder('gold', 0.04, 0.045, 0.3, 0.34, 0, half + 0.25, 10);
  }
  if (L === 10) {
    b.crystal('crystal', 0.12, 0.26, 0, w * 0.3 + 0.55, 0);
    coin(b, -0.05, 0.07, half + 0.45, 0.07);
    coin(b, 0.08, 0.07, half + 0.52, 0.06);
  }
  return b.build();
}

/** Coin Storage (2x2): coin shed -> stone and vault door -> golden roof -> columns -> wings -> dome -> golden vault. */
export function buildCoinStorage(level, materials) {
  const L = clamp(level);
  const b = new ModelBuilder(id2('coin_storage', L), materials);
  const W = F * (L >= 6 ? 0.4 : L >= 3 ? 0.36 : 0.32);
  const H = F * (L >= 6 ? 0.2 : L >= 3 ? 0.17 : 0.14);
  const baseH = L >= 3 ? 0.06 : 0;
  const wall = L >= 10 ? 'gold' : L >= 6 ? 'warmWhite' : L >= 3 ? 'stone' : 'wood';
  const roof = L >= 10 ? 'yellow' : L >= 5 ? 'gold' : L >= 3 ? 'redRoof' : 'woodDark';
  const rise = F * (L >= 6 ? 0.1 : 0.08);

  if (L >= 8) {
    for (const d of [-1, 1]) {
      b.box('warmWhite', 0.3, 0.26, 0.3, d * 0.82, 0, -0.1);
      b.pyramid('gold', 0.34, 0.16, d * 0.82, 0.26, -0.1);
    }
  }
  if (baseH) b.box(L >= 9 ? 'warmWhite' : 'stoneDark', W * 1.12, baseH, W * 1.12, 0, 0, 0);
  b.box(wall, W, H, W, 0, baseH, 0);
  b.pyramid(roof, W * 1.12, rise, 0, baseH + H, 0);
  if (L >= 7 && L < 10) b.box('royalBlue', W * 1.002, 0.05, W * 1.002, 0, baseH + H - 0.1, 0);

  const half = W / 2;
  if (L < 4) doorOn(b, half, H * 0.55, 0.22);
  else {
    const dm = L >= 7 ? 'gold' : 'steel';
    b.disc(dm, 0.15, 0.05, 0, baseH + H * 0.5, half + 0.025, 'z', 24);
    b.disc('stoneDark', 0.07, 0.07, 0, baseH + H * 0.5, half + 0.03, 'z', 12);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      b.sphere('dark', 0.012, Math.cos(a) * 0.115, baseH + H * 0.5 + Math.sin(a) * 0.115, half + 0.055, 1, 5);
    }
  }
  if (L >= 2) coin(b, half + 0.02, baseH + H * 0.55, -0.12, L >= 6 ? 0.1 : 0.08, 'x');
  if (L >= 6) {
    for (const x of [-0.3, -0.15, 0.15, 0.3]) {
      b.cylinder('white', 0.035, 0.035, H * 0.95, x * (W / 0.6) * 1.2, baseH, half + 0.07, 10);
    }
  }
  if (L >= 9) {
    b.dome('gold', 0.2, 0.8, 0, baseH + H + rise * 0.55, 0);
    b.cylinder('gold', 0.01, 0.01, 0.12, 0, baseH + H + rise * 0.55 + 0.16, 0, 5);
    b.sphere('gold', 0.025, 0, baseH + H + rise * 0.55 + 0.28, 0, 1, 8);
  }
  if (L >= 5) for (const [x, z] of [[0.6, 0.55], [0.72, 0.5], [0.5, 0.64]]) coin(b, x, 0.05, z, 0.055);
  if (L === 10) b.crystal('crystal', 0.12, 0.3, 0, baseH + H + rise * 0.55 + 0.48, 0);
  return b.build();
}

/** Gem Mine (2x2): crystal cave -> blue, purple crystals -> extraction -> workshop -> machinery -> pillars -> glow -> sanctuary -> floating crystals. */
export function buildGemMine(level, materials) {
  const L = clamp(level);
  const b = new ModelBuilder(id2('gem_mine', L), materials);
  const w = F * Math.min(0.82, 0.5 + 0.035 * (L - 1));
  hill(b, L >= 9 ? 'stoneLight' : 'stoneDark', w, 0.28, L >= 7 ? 0.42 : 0.34);
  const half = w / 2;
  b.box('dark', 0.4, 0.26, 0.06, 0, 0, half + 0.005);
  if (L >= 4) {
    b.box('wood', 0.04, 0.28, 0.07, -0.22, 0, half + 0.01);
    b.box('wood', 0.04, 0.28, 0.07, 0.22, 0, half + 0.01);
    b.box('woodLight', 0.48, 0.04, 0.07, 0, 0.26, half + 0.01);
  }
  // crystals around the entrance: one at level 1, blue at level 2, purple at level 3
  const cl = (m, x, z, wd, h) => b.crystal(m, wd * 1.4, h * 1.35, x, (h * 1.35) / 2, half + z);
  cl(L >= 3 ? 'crystalPurple' : 'crystalBlue', -0.38, 0.28, 0.18, 0.44);
  if (L >= 2) {
    cl('crystalBlue', -0.2, 0.4, 0.14, 0.3);
    cl('crystalBlue', 0.38, 0.38, 0.2, 0.52);
    cl('crystalBlue', 0.2, 0.46, 0.14, 0.32);
  }
  if (L >= 3) {
    cl('crystalPurple', 0.6, 0.3, 0.18, 0.5);
    cl('crystalPurple', -0.6, 0.26, 0.16, 0.4);
  }
  if (L >= 5) cl('crystalPink', -0.72, 0.18, 0.18, 0.46);
  if (L >= 4 && L < 6) {
    b.box('woodLight', 0.4, 0.06, 0.3, 0.78, 0, half * 0.6);
    b.cylinder('woodDark', 0.025, 0.03, 0.4, 0.7, 0.06, half * 0.6, 6);
    b.beam('woodDark', 0.7, 0.46, half * 0.6, 0.9, 0.4, half * 0.6, 0.03);
  }
  if (L === 5) {
    b.box('warmWhite', 0.34, 0.24, 0.34, -0.85, 0, half * 0.4);
    b.pyramid('purple', 0.38, 0.17, -0.85, 0.24, half * 0.4);
  }
  if (L >= 6) {
    b.cylinder('steel', 0.025, 0.03, 0.8, 0.72, 0, half * 0.5, 6);
    b.cylinder('steel', 0.025, 0.03, 0.8, 0.9, 0, half * 0.7, 6);
    b.beam('steel', 0.72, 0.78, half * 0.5, 0.9, 0.78, half * 0.7, 0.04);
    b.cylinder('glass', 0.07, 0.07, 0.18, 0.62, 0, half * 0.8, 10);
    b.cylinder('pink', 0.06, 0.06, 0.16, 1.0, 0, half * 0.9, 10);
  }
  if (L >= 7) {
    b.crystal('crystalBlue', 0.3, 1.0, -0.4, 0.55, -half * 0.4);
    b.crystal('crystalPurple', 0.32, 1.15, 0.5, 0.6, -half * 0.45);
  }
  if (L >= 8) b.crystal('crystal', 0.34, 1.25, 0, 0.7, -half * 0.5);
  if (L >= 9) {
    for (const d of [-1, 1]) {
      b.box('warmWhite', 0.22, 0.55, 0.22, d * 0.95, 0, 0.2);
      b.dome('gold', 0.14, 0.7, d * 0.95, 0.55, 0.2);
    }
  }
  if (L >= 8) {
    b.cylinder('dark', 0.012, 0.015, 0.22, -0.5, 0, half + 0.5, 6);
    b.sphere('crystal', 0.04, -0.5, 0.22, half + 0.5, 1, 8);
  }
  if (L === 10) {
    const fl = [[-0.55, 1.15, 0.0, 0.1, 'crystal'], [0.62, 1.3, 0.1, 0.12, 'crystalPink'], [-0.2, 1.55, -0.1, 0.09, 'crystalPurple'], [0.2, 1.7, 0.1, 0.08, 'crystal']];
    for (const [x, y, z, s, m] of fl) b.crystal(m, s * 1.2, s * 2.2, x, y, z);
  }
  return b.build();
}
