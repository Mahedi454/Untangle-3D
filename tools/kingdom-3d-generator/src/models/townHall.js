import { ModelBuilder } from './builder.js';
import { doorOn, windowOn } from './kit.js';

/** Footprint side in tiles (the Town Hall is 2x2). Fractions from the 2D art are multiplied by this. */
const F = 2;

/**
 * Per-level spec, taken from the 2D Town Hall art (src/components/kingdom/art/TownHallArt.tsx) so the
 * 3D model keeps the same proportions: wall width/height and base are fractions of the footprint.
 */
function specFor(level) {
  const rows = [
    { wall: 'wood', wallW: 0.46, wallH: 0.2, base: 0, roof: 'thatch', roofH: 0.15, roofGold: false },
    { wall: 'wood', wallW: 0.58, wallH: 0.23, base: 0.06, roof: 'woodDark', roofH: 0.17, roofGold: false },
    { wall: 'warmWhite', wallW: 0.62, wallH: 0.25, base: 0.06, roof: 'royalBlue', roofH: 0.2, roofGold: false },
    { wall: 'stone', wallW: 0.7, wallH: 0.3, base: 0.07, roof: 'royalBlue', roofH: 0.21, roofGold: false },
    { wall: 'stone', wallW: 0.7, wallH: 0.3, base: 0.07, roof: 'royalBlue', roofH: 0.21, roofGold: false },
    { wall: 'stone', wallW: 0.72, wallH: 0.31, base: 0.07, roof: 'royalBlue', roofH: 0.22, roofGold: true },
    { wall: 'warmWhite', wallW: 0.62, wallH: 0.31, base: 0.07, roof: 'royalBlue', roofH: 0.22, roofGold: true },
    { wall: 'warmWhite', wallW: 0.62, wallH: 0.32, base: 0.07, roof: 'royalBlue', roofH: 0.22, roofGold: true },
    { wall: 'warmWhite', wallW: 0.72, wallH: 0.36, base: 0.08, roof: 'royalBlue', roofH: 0.24, roofGold: true },
    { wall: 'warmWhite', wallW: 0.76, wallH: 0.38, base: 0.09, roof: 'gold', roofH: 0.26, roofGold: true },
  ];
  return rows[Math.min(10, Math.max(1, level)) - 1];
}

function sideTower(b, x, z, level) {
  const side = 0.15 * F;
  const h = 0.4 * F;
  const gold = level >= 10;
  b.box('warmWhite', side, h, side, x, 0, z);
  b.pyramid(gold ? 'gold' : 'royalBlue', side * 1.16, 0.17 * F, x, h, z);
  // narrow window on the front-left face
  b.box('glass', 0.012, h * 0.22, side * 0.36, x + side / 2 + 0.005, h * 0.5, z);
  if (level >= 8) b.flag('purple', x, h + 0.17 * F, z, 0.24, 0.8);
}

/**
 * Town Hall: 10 levels from a wooden hut to a legendary golden hall with a crystal crown.
 * Real geometry only: foundation, walls, roofs, door, windows, columns, trim and towers.
 */
export function buildTownHall(level, materials) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const s = specFor(L);
  const b = new ModelBuilder(`town_hall_lv${String(L).padStart(2, '0')}`, materials);

  const W = s.wallW * F;
  const H = s.wallH * F;
  const baseH = s.base * F;
  const roofRise = s.roofH * F;

  // ---- foundation (and entrance steps for the palace levels)
  if (baseH > 0) {
    b.box(L >= 9 ? 'warmWhite' : 'stone', W * 1.1, baseH, W * 1.1, 0, 0, 0);
  }
  if (L >= 9) {
    b.box('stoneLight', W * 1.24, 0.05, W * 1.24, 0, 0, 0.02);
    b.box('stoneLight', W * 0.5, 0.05, 0.16, 0, 0.05, W * 0.55 + 0.1);
  }

  // ---- hall walls and roof
  b.box(s.wall, W, H, W, 0, baseH, 0);
  b.pyramid(s.roof, W * 1.14, roofRise, 0, baseH + H, 0);

  // ---- gold roof edge (level 6+)
  if (s.roofGold) {
    const y = baseH + H + 0.012;
    const e = (W * 1.14) / 2;
    const t = 0.04;
    b.beam('gold', -e, y, e, e, y, e, t);
    b.beam('gold', e, y, e, e, y, -e, t);
    b.beam('gold', e, y, -e, -e, y, -e, t);
    b.beam('gold', -e, y, -e, -e, y, e, t);
  }

  // ---- door (front, +z) with a frame, lintel and entrance steps
  const doorW = 0.3;
  const doorH = H * 0.62;
  doorOn(b, W / 2, doorH, doorW, 'door', 0, baseH);
  if (L >= 3) {
    b.box(L >= 9 ? 'gold' : 'woodDark', doorW + 0.1, 0.05, 0.06, 0, baseH + doorH, W / 2 + 0.012);
  }
  if (baseH > 0.05) {
    b.box('stoneLight', 0.62, baseH * 0.5, 0.2, 0, 0, W / 2 + 0.2);
    b.box('stoneLight', 0.5, baseH, 0.12, 0, 0, W / 2 + 0.1);
  }

  // ---- stone corner pilasters and eave trim (level 3+)
  if (L >= 3) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) b.box('stoneLight', 0.07, H, 0.07, (sx * W) / 2, baseH, (sz * W) / 2);
    }
    b.box('stoneLight', W * 1.06, 0.035, W * 1.06, 0, baseH + H - 0.03, 0);
  }

  // ---- windows (framed, with sills)
  if (L < 3) windowOn(b, 'x', W / 2, baseH + H * 0.4, H * 0.34, W * 0.22, W * 0.18);
  if (L >= 3) windowOn(b, 'x', W / 2, baseH + H * 0.36, H * 0.34, W * 0.2, W * 0.22);
  if (L >= 4) {
    windowOn(b, 'x', W / 2, baseH + H * 0.36, H * 0.34, W * 0.2, -W * 0.22);
    windowOn(b, 'z', W / 2, baseH + H * 0.36, H * 0.34, W * 0.18, -W * 0.3);
    windowOn(b, 'z', W / 2, baseH + H * 0.36, H * 0.34, W * 0.18, W * 0.3);
  }

  // ---- balcony with gold rail (level 8+)
  if (L >= 8) {
    const y = baseH + H * 0.56;
    b.box('gold', W * 0.82, 0.04, 0.16, 0, y, W / 2 + 0.08);
    b.beam('gold', -W * 0.4, y + 0.12, W / 2 + 0.15, W * 0.4, y + 0.12, W / 2 + 0.15, 0.03);
    for (let i = 0; i <= 6; i++) {
      const x = -W * 0.4 + (W * 0.8 * i) / 6;
      b.cylinder('gold', 0.012, 0.012, 0.12, x, y + 0.04, W / 2 + 0.15, 6);
    }
  }

  // ---- palace columns (level 9+)
  if (L >= 9) {
    for (const x of [-0.62, -0.36, 0.36, 0.62].map((v) => v * W * 0.62)) {
      b.cylinder('white', 0.05, 0.05, H * 0.95, x, baseH, W / 2 + 0.09, 12);
      b.box('gold', 0.14, 0.03, 0.14, x, baseH + H * 0.95, W / 2 + 0.09);
    }
  }

  // ---- royal side towers (level 7+)
  if (L >= 7) {
    const sx = W / 2 + 0.1 + 0.075 * F;
    sideTower(b, -sx, -0.05, L);
    sideTower(b, sx, -0.05, L);
  }

  // ---- central tower (level 5+) or a plain flag
  if (L >= 5) {
    const tower = 0.25 * F;
    const apex = baseH + H + roofRise;
    const towerH = Math.max((L >= 9 ? 0.62 : 0.52) * F, apex + 0.34);
    const tz = -W * 0.2;
    b.box(L >= 7 ? 'warmWhite' : 'stone', tower, towerH, tower, 0, baseH * 0, tz);
    if (L >= 8) {
      // clock faces on the +z and +x sides
      for (const face of ['z', 'x']) {
        const cx = face === 'x' ? tower / 2 + 0.012 : 0;
        const cz = face === 'z' ? tz + tower / 2 + 0.012 : tz;
        b.disc('gold', 0.115, 0.014, cx, towerH * 0.66, cz, face);
        b.disc('white', 0.095, 0.02, cx + (face === 'x' ? 0.004 : 0), towerH * 0.66, cz + (face === 'z' ? 0.004 : 0), face);
        if (face === 'z') {
          b.box('dark', 0.012, 0.07, 0.01, cx, towerH * 0.66 + 0.035, cz + 0.014);
          b.box('dark', 0.05, 0.012, 0.01, cx + 0.025, towerH * 0.66, cz + 0.014);
        } else {
          b.box('dark', 0.01, 0.07, 0.012, cx + 0.014, towerH * 0.66 + 0.035, cz);
          b.box('dark', 0.01, 0.012, 0.05, cx + 0.014, towerH * 0.66, cz + 0.025);
        }
      }
    } else {
      b.box('glass', 0.02, towerH * 0.2, tower * 0.36, tower / 2 + 0.005, towerH * 0.62, tz);
    }
    if (L >= 9) {
      b.dome('gold', tower * 0.58, 0.8, 0, towerH, tz);
    }
    const roofKey = L >= 6 ? 'gold' : 'royalBlue';
    const roofBase = L >= 9 ? towerH + tower * 0.4 : towerH;
    const roofSide = L >= 9 ? tower * 0.7 : tower * 1.12;
    const rise = L >= 9 ? 0.26 * F * 0.7 : 0.38 * F * 0.5 * 1.0;
    b.pyramid(roofKey, roofSide, rise, 0, roofBase, tz);
    const top = roofBase + rise;
    if (L < 10) {
      b.flag('gold', 0, top, tz, 0.34, 1);
    } else {
      // legendary crystal crown
      b.crystal('crystal', 0.2, 0.46, 0, top + 0.26, tz);
      b.crystal('crystal', 0.09, 0.2, 0.17, top + 0.06, tz + 0.04);
      b.crystal('crystal', 0.09, 0.2, -0.17, top + 0.06, tz - 0.04);
    }
  } else {
    b.flag('gold', 0, baseH + H + roofRise, 0, 0.3, 0.9);
  }

  // ---- banners hanging on the hall (level 10)
  if (L === 10) {
    for (const x of [-W * 0.46, W * 0.46]) {
      b.box('royalBlue', 0.12, 0.36, 0.014, x, baseH + H * 0.28, W / 2 + 0.03);
      b.box('gold', 0.12, 0.025, 0.018, x, baseH + H * 0.28 + 0.36, W / 2 + 0.03);
    }
  }

  return b.build();
}
