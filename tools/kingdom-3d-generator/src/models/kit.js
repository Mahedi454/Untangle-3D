/** Small reusable pieces shared by all buildings (trees, bushes, lamps, fences, coins, crystals...). */

export function tree(b, x, z, s = 0.5, leaf = 'leaf') {
  b.cylinder('woodDark', 0.035 * s * 2, 0.05 * s * 2, 0.42 * s, x, 0, z, 6);
  b.sphere(leaf, 0.27 * s, x, 0.3 * s, z, 1, 10);
  b.sphere(leaf, 0.19 * s, x - 0.08 * s, 0.55 * s, z + 0.03 * s, 1, 8);
}

export function bush(b, x, z, r = 0.1, leaf = 'leaf') {
  b.sphere(leaf, r, x, 0, z, 0.8, 8);
  b.sphere(leaf, r * 0.7, x + r * 0.7, 0, z + r * 0.3, 0.8, 8);
}

export function flowers(b, x, z, w = 0.2) {
  b.box('leaf', w, 0.025, w * 0.7, x, 0, z);
  const cols = ['pink', 'yellow', 'white', 'violet'];
  cols.forEach((c, i) => b.sphere(c, 0.022, x + (i - 1.5) * w * 0.25, 0.02, z + (i % 2 ? 0.02 : -0.02), 1, 5));
}

export function lamp(b, x, z, h = 0.3, glow = 'gold') {
  b.cylinder('dark', 0.012, 0.015, h, x, 0, z, 6);
  b.sphere(glow, 0.03, x, h, z, 1, 6);
}

export function coin(b, x, y, z, r = 0.04, face = 'z') {
  b.disc('gold', r, r * 0.3, x, y, z, face, 12);
}

/** Posts and rails along the two front edges (+z and +x) of a square of half-size `half`. */
export function fence(b, half, mat = 'warmWhite', h = 0.13) {
  const n = 6;
  for (let i = 0; i <= n; i++) {
    const t = -half + (2 * half * i) / n;
    b.cylinder(mat, 0.012, 0.012, h, t, 0, half, 5);
    if (i > 0) b.cylinder(mat, 0.012, 0.012, h, half, 0, t, 5);
  }
  b.beam(mat, -half, h * 0.8, half, half, h * 0.8, half, 0.016);
  b.beam(mat, half, h * 0.8, half, half, h * 0.8, -half, 0.016);
}

/**
 * Window on the +z face (face = 'z') or +x face (face = 'x') of a wall of half-size `half`: glass in a
 * light frame with a mullion and a stone sill, so windows read as real openings from far away.
 */
export function windowOn(b, face, half, y, h, w, offset = 0, mat = 'glass') {
  const fw = w + 0.04;
  const fh = h + 0.04;
  if (face === 'z') {
    b.box('cream', fw, fh, 0.026, offset, y - 0.02, half + 0.002);
    b.box(mat, w, h, 0.03, offset, y, half + 0.005);
    b.box('cream', 0.01, h, 0.034, offset, y, half + 0.006);
    b.box('stoneLight', w + 0.07, 0.02, 0.05, offset, y - 0.04, half + 0.02);
  } else {
    b.box('cream', 0.026, fh, fw, half + 0.002, y - 0.02, offset);
    b.box(mat, 0.03, h, w, half + 0.005, y, offset);
    b.box('cream', 0.034, h, 0.01, half + 0.006, y, offset);
    b.box('stoneLight', 0.05, 0.02, w + 0.07, half + 0.02, y - 0.04, offset);
  }
}

/** Door on the +z face with a frame, a stone step and a knob. `y0` is the floor height. */
export function doorOn(b, half, h, w = 0.26, mat = 'door', offset = 0, y0 = 0) {
  b.box('cream', w + 0.06, h + 0.03, 0.04, offset, y0, half + 0.004);
  b.box(mat, w, h, 0.05, offset, y0, half + 0.012);
  b.box('stoneLight', w + 0.12, 0.03, 0.1, offset, y0, half + 0.07);
  b.sphere('gold', 0.012, offset + w * 0.3, y0 + h * 0.45, half + 0.045, 1, 5);
}

export function chimney(b, x, y, z, s = 1) {
  b.box('stoneDark', 0.09 * s, 0.18 * s, 0.09 * s, x, y, z);
  b.sphere('white', 0.03 * s, x, y + 0.2 * s, z, 1, 6);
}

export function gear(b, x, y, z, r = 0.06) {
  b.disc('steel', r, 0.02, x, y, z, 'x', 12);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    b.boxR('steel', 0.02, r * 0.6, 0.02, x + 0.012, y + Math.sin(a) * r, z + Math.cos(a) * r, a, 0, 0);
  }
}
