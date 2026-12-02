import { ModelBuilder } from './builder.js';
import { bush, lamp, tree } from './kit.js';

function bed(b, x, z, s, k) {
  b.box('leaf', s * 2, 0.04, s * 2, x, 0, z);
  const cols = ['pink', 'yellow', 'violet', 'white', 'red', 'glass'];
  for (let i = 0; i < 6; i++) {
    const da = ((i % 3) - 1) * s * 0.55;
    const db = (Math.floor(i / 3) - 0.5) * s * 0.9;
    b.sphere(cols[(k + i) % cols.length], 0.035, x + da, 0.035, z + db, 1, 6);
  }
}

function statue(b, x, z, gold) {
  b.box('stoneLight', 0.12, 0.09, 0.12, x, 0, z);
  b.cylinder(gold ? 'gold' : 'white', 0.025, 0.035, 0.16, x, 0.09, z, 8);
  b.sphere(gold ? 'gold' : 'white', 0.035, x, 0.25, z, 1, 8);
}

/** Royal Garden (2x2): lawn -> beds, paths -> hedges, trees -> centre bed, lamps -> arch -> statues, pergola -> ornate gold centrepiece. */
export function buildRoyalGarden(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const b = new ModelBuilder(`royal_garden_lv${String(L).padStart(2, '0')}`, materials);
  const h = 0.95; // half size of the lawn

  b.box(L >= 9 ? 'paving' : 'stoneLight', h * 2 + 0.1, 0.05, h * 2 + 0.1, 0, 0, 0);
  b.box(L >= 3 ? 'lawn' : 'lawn', h * 2, 0.07, h * 2, 0, 0, 0);
  const pathMat = L >= 9 ? 'paving' : 'sand';
  b.box(pathMat, 0.24, 0.012, h * 2, 0, 0.07, 0);
  if (L >= 3) b.box(pathMat, h * 2, 0.012, 0.24, 0, 0.07, 0);
  if (L >= 9) b.torus(pathMat, 0.5, 0.05, 0, 0.075, 0, -Math.PI / 2);

  if (L <= 2) {
    bush(b, -0.6, -0.6, 0.11);
    bush(b, 0.62, -0.5, 0.11);
    if (L >= 2) bush(b, -0.55, 0.65, 0.11);
    for (const [x, z, m] of [[-0.55, -0.15, 'pink'], [0.5, 0.45, 'yellow'], [0.35, -0.55, 'white'], [-0.4, 0.4, 'violet']]) {
      b.sphere(m, 0.03, x, 0.07, z, 1, 6);
    }
  } else {
    bed(b, -0.55, -0.55, 0.28, 0);
    bed(b, 0.55, -0.55, 0.28, 2);
    bed(b, -0.55, 0.55, 0.28, 4);
    bed(b, 0.55, 0.55, 0.28, 1);
  }
  if (L >= 2) {
    // bench
    b.box('wood', 0.26, 0.05, 0.1, 0.04, 0.07, -0.72);
    b.box('woodLight', 0.26, 0.1, 0.02, 0.04, 0.12, -0.78);
  }
  if (L >= 4) {
    for (let t = -0.8; t <= 0.81; t += 0.4) {
      b.box('hedge', 0.2, 0.12, 0.1, t, 0.07, -h + 0.04);
      b.box('hedge', 0.1, 0.12, 0.2, -h + 0.04, 0.07, t);
      b.box('hedge', 0.2, 0.12, 0.1, t, 0.07, h - 0.04);
      b.box('hedge', 0.1, 0.12, 0.2, h - 0.04, 0.07, t);
    }
    tree(b, -0.88, -0.88, 0.5);
    tree(b, 0.88, -0.88, 0.5);
  }
  if (L >= 5) {
    // central flower arrangement and lamps
    b.cylinder('stoneLight', 0.16, 0.16, 0.06, 0, 0.07, 0, 20);
    b.cylinder('lawn', 0.13, 0.13, 0.07, 0, 0.07, 0, 20);
    for (let i = 0; i < 5; i++) b.sphere(['pink', 'yellow', 'violet', 'white', 'red'][i], 0.03, Math.cos(i * 1.26) * 0.08, 0.14, Math.sin(i * 1.26) * 0.08, 1, 6);
    lamp(b, -0.3, 0.9, 0.28, L >= 9 ? 'gold' : 'crystal');
    lamp(b, 0.9, -0.3, 0.28, L >= 9 ? 'gold' : 'crystal');
  }
  if (L >= 6) {
    const m = L >= 9 ? 'gold' : 'white';
    b.box(m, 0.035, 0.42, 0.035, 0.9, 0.07, 0.75);
    b.box(m, 0.035, 0.42, 0.035, 0.9, 0.07, 1.0);
    b.box(m, 0.035, 0.035, 0.3, 0.9, 0.49, 0.875);
    b.sphere('pink', 0.04, 0.9, 0.49, 0.875, 1, 6);
    tree(b, -0.9, 0.35, 0.45);
  }
  if (L >= 7) {
    for (const [x, z] of [[-0.55, 0.0], [0.55, 0.0]]) b.box('hedge', 0.2, 0.16, 0.5, x * 0.0 + x, 0.07, z - 0.1);
    statue(b, -0.8, -0.1, L >= 9);
    statue(b, -0.1, -0.8, L >= 9);
  }
  if (L >= 8) {
    // pergola
    for (const [x, z] of [[0.62, -0.95], [0.95, -0.95], [0.95, -0.62], [0.62, -0.62]]) b.cylinder('woodLight', 0.02, 0.02, 0.4, x, 0.07, z, 6);
    b.box('woodLight', 0.38, 0.03, 0.38, 0.785, 0.47, -0.785);
    b.sphere('pink', 0.035, 0.66, 0.5, -0.9, 1, 6);
  }
  if (L >= 9) {
    for (const [x, z] of [[-0.45, 0.2], [0.2, -0.45], [0.45, 0.2], [-0.2, 0.45]]) {
      b.cylinder('woodDark', 0.012, 0.012, 0.1, x, 0.07, z, 5);
      b.sphere('leafDark', 0.07, x, 0.15, z, 1, 10);
    }
  }
  if (L === 10) {
    b.box('paving', 0.4, 0.1, 0.4, 0, 0.07, 0);
    b.box('gold', 0.26, 0.08, 0.26, 0, 0.17, 0);
    b.crystal('crystal', 0.2, 0.5, 0, 0.5, 0);
  }
  return b.build();
}
