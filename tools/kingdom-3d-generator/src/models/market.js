import { ModelBuilder } from './builder.js';
import { bush, flowers, lamp, tree } from './kit.js';

const STRIPES = [['red', 'white'], ['royalBlue', 'white'], ['yellow', 'white'], ['green', 'white']];

/** Striped awning: a tilted band made of alternating coloured slats. */
function awning(b, cx, y, z, w, d, pair, tilt = 0.45) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = cx - w / 2 + (w * (i + 0.5)) / n;
    b.boxR(pair[i % 2], w / n, 0.018, d, x, y, z, tilt, 0, 0);
  }
}

function goods(b, x, y, z) {
  ['red', 'yellow', 'green', 'violet', 'orange'].forEach((m, i) => b.sphere(m, 0.032, x + (i - 2) * 0.06, y + (i % 2) * 0.02, z, 1, 6));
}

function stall(b, x, z, pair, w = 0.4) {
  b.box('wood', w, 0.12, 0.2, x, 0, z);
  goods(b, x, 0.12, z);
  for (const dx of [-w / 2 + 0.02, w / 2 - 0.02]) b.cylinder('woodDark', 0.015, 0.015, 0.3, x + dx, 0, z + 0.1, 6);
  awning(b, x, 0.33, z + 0.02, w * 1.05, 0.26, pair);
}

function shop(b, x, z, w, h, roofRise, pair, wall, roof, royal) {
  b.box(wall, w, h, w, x, 0, z);
  b.box('door', w * 0.4, h * 0.55, 0.05, x, 0, z + w / 2 + 0.01);
  b.pyramid(roof, w * 1.1, roofRise, x, h, z);
  awning(b, x, h * 0.62, z + w / 2 + 0.08, w * 0.9, 0.2, pair);
  if (royal) {
    const e = (w * 1.1) / 2;
    b.beam('gold', x - e, h + 0.012, z + e, x + e, h + 0.012, z + e, 0.022);
    b.beam('gold', x + e, h + 0.012, z + e, x + e, h + 0.012, z - e, 0.022);
  }
}

/** Market (2x2): wooden stall -> awnings -> stone market -> shops, bunting -> plaza -> royal blue-and-gold market square. */
export function buildMarket(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`market_lv${String(L).padStart(2, '0')}`, materials);
  const royal = L >= 9;
  const wall = royal ? 'warmWhite' : L >= 7 ? 'cream' : 'sand';
  const roof = royal ? 'royalBlue' : 'redRoof';

  if (L >= 8) b.box(royal ? 'paving' : 'stoneLight', 1.7, 0.03, 1.5, 0, 0, 0.1);
  if (L <= 4) {
    b.box('wood', 0.3 + 0.04 * L, 0.14, 0.24, 0, 0, 0);
    goods(b, 0, 0.14, 0.0);
    for (const dx of [-0.15 - 0.02 * L, 0.15 + 0.02 * L]) for (const dz of [-0.1, 0.1]) b.cylinder('woodDark', 0.018, 0.018, 0.42, dx, 0, dz, 6);
    if (L <= 2) b.pyramid(L === 1 ? 'thatch' : 'woodDark', 0.46, 0.14, 0, 0.42, 0);
    else {
      awning(b, 0, 0.45, 0.0, 0.62, 0.3, STRIPES[0], 0.4);
      b.box('yellow', 0.16, 0.1, 0.012, 0.22, 0.3, 0.14); // blank sign
    }
    if (L >= 2) b.box('woodLight', 0.14, 0.12, 0.14, 0.42, 0, 0.28);
    if (L >= 3) b.cylinder('woodDark', 0.07, 0.07, 0.14, -0.42, 0, 0.28, 10);
    if (L >= 4) stall(b, -0.58, 0.05, STRIPES[2], 0.4);
  } else if (L <= 6) {
    b.box('stoneDark', 1.0, 0.07, 0.8, 0, 0, 0);
    shop(b, 0, -0.1, 0.62, 0.34, 0.26, STRIPES[0], wall, roof, false);
    stall(b, -0.62, 0.3, STRIPES[1], 0.42);
    stall(b, 0.62, 0.3, STRIPES[2], 0.42);
    if (L === 6) {
      b.beam('dark', -0.7, 0.5, 0.55, 0.7, 0.5, 0.55, 0.008);
      ['red', 'yellow', 'royalBlue', 'green', 'pink'].forEach((m, i) => b.cone(m, 0.04, 0.09, -0.56 + i * 0.28, 0.4, 0.55, 3));
      lamp(b, -0.2, 0.7, 0.26, 'yellow');
    }
  } else {
    shop(b, -0.55, -0.2, 0.5, 0.34, 0.26, STRIPES[1], wall, roof, royal);
    shop(b, 0.55, -0.2, 0.5, 0.34, 0.26, STRIPES[2], wall, roof, royal);
    shop(b, 0, -0.38, 0.56, royal ? 0.46 : 0.4, 0.3, STRIPES[0], wall, roof, royal);
    if (L >= 8) {
      b.beam('dark', -0.7, 0.62, 0.25, 0.7, 0.62, 0.25, 0.008);
      ['red', 'yellow', 'royalBlue', 'green', 'pink'].forEach((m, i) => b.cone(m, 0.04, 0.09, -0.56 + i * 0.28, 0.52, 0.25, 3));
      stall(b, -0.62, 0.62, STRIPES[3], 0.4);
      stall(b, 0.64, 0.66, STRIPES[0], 0.4);
      b.cylinder('dark', 0.012, 0.012, 0.3, -0.1, 0, 0.7, 6);
      b.box('red', 0.1, 0.06, 0.012, -0.05, 0.22, 0.7);
    }
    lamp(b, -0.85, 0.3, 0.24, royal ? 'gold' : 'yellow');
    lamp(b, 0.9, 0.34, 0.24, royal ? 'gold' : 'yellow');
    flowers(b, -0.2, 0.55, 0.14);
    flowers(b, 0.25, 0.58, 0.14);
  }
  if (royal) {
    // central fountain in the square
    b.cylinder('stoneLight', 0.16, 0.16, 0.07, 0, 0.03, 0.25, 20);
    b.cylinder('water', 0.13, 0.13, 0.08, 0, 0.03, 0.25, 20);
    b.cylinder('water', 0.014, 0.014, 0.16, 0, 0.1, 0.25, 6);
    b.sphere(L === 10 ? 'crystal' : 'white', 0.03, 0, 0.25, 0.25, 1, 8);
  }
  if (L === 10) {
    tree(b, -0.9, 0.5, 0.6);
    tree(b, 0.92, 0.55, 0.6);
    flowers(b, -0.45, 0.8, 0.16);
    flowers(b, 0.45, 0.82, 0.16);
  } else if (L >= 7) bush(b, -0.9, 0.55, 0.08);
  return b.build();
}
