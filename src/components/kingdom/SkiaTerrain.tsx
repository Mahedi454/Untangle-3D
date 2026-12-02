import {
  Canvas,
  PaintStyle,
  Picture,
  Skia,
  type SkCanvas,
  type SkPaint,
  type SkPicture,
} from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { getTheme, type KingdomTheme } from '../../constants/buildings';
import { shade } from '../../constants/colors';
import { GRID } from '../../engine/kingdomEngine';
import { tileHash } from './WorldProps';

/**
 * GPU renderer for the static ground of the village (grass tiles, fence, forest, rocks, flowers).
 * Everything is recorded once into a Skia Picture, so panning and zooming only moves one texture
 * instead of re-drawing ~2,000 vector shapes. Buildings stay interactive vector art on top.
 */

type Pt = [number, number];

const TILE_W = 64;
const TILE_H = 32;
const RING = 2;
const WORLD_H = 1100;

const N = GRID + RING * 2;
const W = N * TILE_W;

const CANOPY: Record<KingdomTheme, [string, string, string]> = {
  meadow: ['#2F6B21', '#33742A', '#3A8029'],
  desert: ['#AE9150', '#BDA05C', '#A58847'],
  snow: ['#7F9FC2', '#93B1D1', '#6F90B4'],
  candy: ['#CC6C9F', '#DC82B2', '#C25A90'],
};

function place(c: number, r: number): Pt {
  return [W / 2 + (c - r) * (TILE_W / 2), WORLD_H / 2 + (c + r - (GRID - 1)) * (TILE_H / 2)];
}

/** Small drawing kit over a Skia canvas with cached paints. */
class Pen {
  private paints = new Map<string, SkPaint>();
  constructor(private readonly canvas: SkCanvas) {}

  private paint(color: string, stroke: number): SkPaint {
    const key = `${color}|${stroke}`;
    let p = this.paints.get(key);
    if (!p) {
      p = Skia.Paint();
      p.setAntiAlias(true);
      p.setColor(Skia.Color(color));
      if (stroke > 0) {
        p.setStyle(PaintStyle.Stroke);
        p.setStrokeWidth(stroke);
      }
      this.paints.set(key, p);
    }
    return p;
  }

  poly(pts: Pt[], color: string) {
    const path = Skia.PathBuilder.Make();
    path.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) path.lineTo(pts[i][0], pts[i][1]);
    path.close();
    this.canvas.drawPath(path.build(), this.paint(color, 0));
  }

  circle(cx: number, cy: number, r: number, color: string) {
    this.canvas.drawCircle(cx, cy, r, this.paint(color, 0));
  }

  oval(cx: number, cy: number, rx: number, ry: number, color: string) {
    this.canvas.drawOval(Skia.XYWHRect(cx - rx, cy - ry, rx * 2, ry * 2), this.paint(color, 0));
  }

  rect(x: number, y: number, w: number, h: number, color: string) {
    this.canvas.drawRect(Skia.XYWHRect(x, y, w, h), this.paint(color, 0));
  }

  line(a: Pt, b: Pt, color: string, width: number) {
    this.canvas.drawLine(a[0], a[1], b[0], b[1], this.paint(color, width));
  }
}

function diamond(cx: number, cy: number): Pt[] {
  return [
    [cx, cy - TILE_H / 2],
    [cx + TILE_W / 2, cy],
    [cx, cy + TILE_H / 2],
    [cx - TILE_W / 2, cy],
  ];
}

function drawTree(pen: Pen, theme: KingdomTheme, cx: number, cy: number, s: number, v: number) {
  if (theme === 'snow') {
    pen.oval(cx, cy + s * 0.04, s * 0.16, s * 0.06, 'rgba(0,0,0,0.16)');
    pen.poly(
      [
        [cx - s * 0.17, cy],
        [cx + s * 0.17, cy],
        [cx, cy - s * 0.3],
      ],
      '#2E8F6A',
    );
    pen.poly(
      [
        [cx - s * 0.12, cy - s * 0.16],
        [cx + s * 0.12, cy - s * 0.16],
        [cx, cy - s * 0.42],
      ],
      '#3AA77C',
    );
    pen.poly(
      [
        [cx - s * 0.06, cy - s * 0.33],
        [cx + s * 0.06, cy - s * 0.33],
        [cx, cy - s * 0.42],
      ],
      '#FFFFFF',
    );
    return;
  }
  if (theme === 'desert') {
    pen.oval(cx, cy + s * 0.04, s * 0.14, s * 0.055, 'rgba(0,0,0,0.16)');
    pen.rect(cx - s * 0.035, cy - s * 0.3, s * 0.07, s * 0.32, '#4DA05E');
    pen.rect(cx - s * 0.13, cy - s * 0.2, s * 0.055, s * 0.14, '#4DA05E');
    pen.rect(cx + s * 0.075, cy - s * 0.24, s * 0.055, s * 0.14, '#4DA05E');
    return;
  }
  if (theme === 'candy') {
    pen.oval(cx, cy + s * 0.04, s * 0.14, s * 0.055, 'rgba(0,0,0,0.14)');
    pen.rect(cx - s * 0.02, cy - s * 0.24, s * 0.04, s * 0.28, '#FFF3F8');
    pen.circle(cx, cy - s * 0.3, s * 0.14, v % 2 ? '#FF5C9D' : '#B58CFF');
    pen.circle(cx, cy - s * 0.3, s * 0.08, '#FFE3F0');
    return;
  }
  const dark = v % 2 ? '#2F6B21' : '#2A6120';
  const mid = v % 2 ? '#3E8A2E' : '#3A8029';
  pen.oval(cx + s * 0.03, cy + s * 0.04, s * 0.2, s * 0.07, 'rgba(0,0,0,0.2)');
  pen.circle(cx, cy - s * 0.16, s * 0.17, dark);
  pen.circle(cx - s * 0.08, cy - s * 0.24, s * 0.12, mid);
  pen.circle(cx + s * 0.07, cy - s * 0.27, s * 0.11, mid);
}

function drawProp(
  pen: Pen,
  theme: KingdomTheme,
  kind: 'tree' | 'rock' | 'flower',
  cx: number,
  cy: number,
  s: number,
) {
  if (kind === 'rock') {
    pen.oval(cx + s * 0.02, cy + s * 0.03, s * 0.13, s * 0.06, 'rgba(0,0,0,0.18)');
    pen.oval(cx, cy - s * 0.02, s * 0.11, s * 0.075, theme === 'snow' ? '#B7C6DE' : '#9AA5B8');
    pen.oval(cx - s * 0.03, cy - s * 0.045, s * 0.05, s * 0.03, 'rgba(255,255,255,0.4)');
    return;
  }
  if (kind === 'flower') {
    const colors = ['#FF6B9A', '#FFC857', '#FFFFFF'];
    [-0.1, 0.02, 0.12].forEach((dx, i) => {
      const y = cy + (i % 2 ? 0.02 : -0.02) * s;
      pen.circle(cx + dx * s, y, s * 0.035, colors[i]);
      pen.circle(cx + dx * s, y, s * 0.014, '#FFE08F');
    });
    return;
  }
  if (theme === 'desert') {
    pen.oval(cx, cy + s * 0.04, s * 0.12, s * 0.05, 'rgba(0,0,0,0.18)');
    pen.rect(cx - s * 0.03, cy - s * 0.26, s * 0.06, s * 0.28, '#3FA567');
    pen.rect(cx - s * 0.11, cy - s * 0.17, s * 0.05, s * 0.12, '#3FA567');
    pen.rect(cx + s * 0.06, cy - s * 0.2, s * 0.05, s * 0.12, '#3FA567');
    return;
  }
  if (theme === 'snow') {
    pen.oval(cx, cy + s * 0.04, s * 0.13, s * 0.055, 'rgba(0,0,0,0.14)');
    pen.rect(cx - s * 0.025, cy - s * 0.04, s * 0.05, s * 0.08, '#7A5A3E');
    pen.poly(
      [
        [cx - s * 0.14, cy - s * 0.03],
        [cx + s * 0.14, cy - s * 0.03],
        [cx, cy - s * 0.2],
      ],
      '#2E8F6A',
    );
    pen.poly(
      [
        [cx - s * 0.1, cy - s * 0.14],
        [cx + s * 0.1, cy - s * 0.14],
        [cx, cy - s * 0.3],
      ],
      '#37A67A',
    );
    pen.poly(
      [
        [cx - s * 0.05, cy - s * 0.25],
        [cx + s * 0.05, cy - s * 0.25],
        [cx, cy - s * 0.3],
      ],
      '#FFFFFF',
    );
    return;
  }
  if (theme === 'candy') {
    pen.oval(cx, cy + s * 0.04, s * 0.12, s * 0.05, 'rgba(0,0,0,0.14)');
    pen.rect(cx - s * 0.018, cy - s * 0.2, s * 0.036, s * 0.24, '#FFF3F8');
    pen.circle(cx, cy - s * 0.25, s * 0.11, '#FF5C9D');
    pen.circle(cx, cy - s * 0.25, s * 0.065, '#FFD1E6');
    pen.circle(cx, cy - s * 0.25, s * 0.025, '#FF5C9D');
    return;
  }
  pen.oval(cx + s * 0.03, cy + s * 0.04, s * 0.15, s * 0.06, 'rgba(0,0,0,0.2)');
  pen.rect(cx - s * 0.025, cy - s * 0.1, s * 0.05, s * 0.14, '#8A5F3E');
  pen.circle(cx, cy - s * 0.2, s * 0.13, '#1F9A62');
  pen.circle(cx - s * 0.07, cy - s * 0.15, s * 0.09, '#27B070');
  pen.circle(cx + s * 0.07, cy - s * 0.16, s * 0.09, '#2BB775');
  pen.circle(cx - s * 0.03, cy - s * 0.25, s * 0.04, 'rgba(255,255,255,0.25)');
}

function drawFence(pen: Pen, off: number, land: number) {
  const lo = off;
  const hi = off + land - 1;
  const [tx, ty] = place(lo, lo);
  const [rx, ry] = place(hi, lo);
  const [bx, by] = place(hi, hi);
  const [lx, ly] = place(lo, hi);
  const T: Pt = [tx, ty - TILE_H / 2];
  const R: Pt = [rx + TILE_W / 2, ry];
  const B: Pt = [bx, by + TILE_H / 2];
  const L: Pt = [lx - TILE_W / 2, ly];
  const lift = TILE_W * 0.07;
  const edges: [Pt, Pt][] = [
    [T, R],
    [R, B],
    [B, L],
    [L, T],
  ];
  for (const [p, q] of edges) {
    pen.line(p, q, 'rgba(0,0,0,0.18)', 5);
    pen.line([p[0], p[1] - lift], [q[0], q[1] - lift], '#B07A3F', 3);
    pen.line([p[0], p[1] - lift * 0.4], [q[0], q[1] - lift * 0.4], '#8A5F2E', 2);
    for (let k = 0; k <= land; k++) {
      const t = k / land;
      const x = p[0] + (q[0] - p[0]) * t;
      const y = p[1] + (q[1] - p[1]) * t;
      pen.rect(x - 2, y - lift * 1.5, 4, lift * 1.7, '#6B4A22');
    }
  }
}

/** Records the whole static ground into a Skia picture. Exported for tests. */
export function recordTerrain(
  themeId: KingdomTheme,
  land: number,
  occupied: Set<string>,
): SkPicture {
  const theme = getTheme(themeId);
  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, W, WORLD_H));
  const pen = new Pen(canvas);
  const off = Math.floor((GRID - land) / 2);

  pen.rect(0, 0, W, WORLD_H, theme.ground);

  // ---- landscape outside the village: clearings, a winding path, hills and distance haze
  const halfW = (N * TILE_W) / 2;
  const halfH = (N * TILE_H) / 2;
  const clearings = [
    { x: W * 0.14, y: WORLD_H * 0.2, rx: 112, ry: 62 },
    { x: W * 0.87, y: WORLD_H * 0.3, rx: 98, ry: 54 },
    { x: W * 0.12, y: WORLD_H * 0.82, rx: 124, ry: 68 },
    { x: W * 0.9, y: WORLD_H * 0.8, rx: 104, ry: 58 },
  ];
  const inClearing = (x: number, y: number) =>
    clearings.some((c) => ((x - c.x) / c.rx) ** 2 + ((y - c.y) / c.ry) ** 2 < 1);
  const pathPts: Pt[] = [];
  const startY = WORLD_H / 2 + halfH * 0.55;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    pathPts.push([W / 2 + Math.sin(t * 5.2) * 46 * t + t * 34, startY + t * (WORLD_H - startY)]);
  }
  const nearPath = (x: number, y: number) =>
    pathPts.some((p) => Math.hypot(p[0] - x, (p[1] - y) * 1.6) < 34);

  const clearingColor = shade(theme.tileA, -0.22);
  for (const c of clearings) {
    pen.oval(c.x, c.y + 4, c.rx * 1.06, c.ry * 1.08, shade(theme.ground, -0.12));
    pen.oval(c.x, c.y, c.rx, c.ry, clearingColor);
  }

  // canopy blobs outside the detailed forest, with varied size and tone so it is not one carpet
  const step = 48;
  const colors = CANOPY[themeId];
  for (let y = 0; y <= WORLD_H + step; y += step * 0.72) {
    for (let x = -step; x <= W + step; x += step) {
      const h = tileHash(Math.round(x / 7) + 11, Math.round(y / 7) + 5);
      const px = x + (h % 16) - 8 + (Math.round(y / (step * 0.72)) % 2 ? step / 2 : 0);
      const py = y + ((h * 3) % 14) - 7;
      const inside =
        Math.abs(px - W / 2) / (halfW + TILE_W) + Math.abs(py - WORLD_H / 2) / (halfH + TILE_H) < 1;
      if (inside || inClearing(px, py) || nearPath(px, py)) continue;
      const r = 17 + (h % 13);
      const base = colors[h % 3];
      const color = h % 7 === 0 ? shade(base, 0.16) : h % 11 === 0 ? shade(base, -0.14) : base;
      pen.circle(px, py, r, color);
      if (h % 5 === 0) pen.circle(px - r * 0.3, py - r * 0.35, r * 0.3, shade(color, 0.1));
    }
  }

  // flowers in the clearings
  const flowerColors = ['#FF6B9A', '#FFC857', '#FFFFFF', '#B58CFF'];
  clearings.forEach((c, ci) => {
    for (let i = 0; i < 16; i++) {
      const h = tileHash(ci * 31 + i, i * 7 + 3);
      const fx = c.x + (((h * 13) % 100) / 100 - 0.5) * c.rx * 1.6;
      const fy = c.y + (((h * 29) % 100) / 100 - 0.5) * c.ry * 1.5;
      if (((fx - c.x) / c.rx) ** 2 + ((fy - c.y) / c.ry) ** 2 > 0.85) continue;
      pen.circle(fx, fy, 2.4, flowerColors[(h + i) % flowerColors.length]);
    }
  });

  // winding dirt path leading away from the village
  for (let i = 0; i < pathPts.length - 1; i++) {
    pen.line(pathPts[i], pathPts[i + 1], shade('#C9AF7C', -0.18), 16);
  }
  for (let i = 0; i < pathPts.length - 1; i++) {
    pen.line(pathPts[i], pathPts[i + 1], '#D9C08E', 11);
  }
  for (const p of pathPts) {
    pen.circle(p[0], p[1], 5.5, '#D9C08E');
  }

  // soft hills: tone variation over the canopy (translucent, so they never compete with the village)
  const hills: [number, number, number, number][] = [
    [W * 0.28, WORLD_H * 0.1, 210, 64],
    [W * 0.76, WORLD_H * 0.06, 240, 74],
    [W * 0.16, WORLD_H * 0.56, 130, 52],
    [W * 0.86, WORLD_H * 0.62, 150, 56],
    [W * 0.42, WORLD_H * 0.94, 220, 60],
    [W * 0.78, WORLD_H * 0.92, 170, 54],
  ];
  for (const [hx, hy, hrx, hry] of hills) {
    pen.oval(hx + 10, hy + 14, hrx, hry, 'rgba(0,0,0,0.07)');
    pen.oval(hx, hy, hrx, hry, 'rgba(255,255,255,0.075)');
    pen.oval(hx - hrx * 0.18, hy - hry * 0.28, hrx * 0.55, hry * 0.4, 'rgba(255,255,255,0.06)');
  }

  // atmospheric depth: pale haze at the top (far away), a gentle shade at the bottom (near)
  const hazeBands = 9;
  for (let i = 0; i < hazeBands; i++) {
    pen.rect(0, 0, W, (WORLD_H * 0.52 * (hazeBands - i)) / hazeBands, 'rgba(196,228,214,0.032)');
  }
  for (let i = 0; i < 6; i++) {
    pen.rect(
      0,
      WORLD_H - (WORLD_H * 0.22 * (6 - i)) / 6,
      W,
      (WORLD_H * 0.22 * (6 - i)) / 6,
      'rgba(6,28,18,0.035)',
    );
  }

  // outer ground diamond
  const lo = -RING;
  const hi = GRID - 1 + RING;
  const [tx, ty] = place(lo, lo);
  const [rx, ry] = place(hi, lo);
  const [bx, by] = place(hi, hi);
  const [lx, ly] = place(lo, hi);
  pen.poly(
    [
      [tx, ty - TILE_H / 2],
      [rx + TILE_W / 2, ry],
      [bx, by + TILE_H / 2],
      [lx - TILE_W / 2, ly],
    ],
    shade(theme.ground, -0.08),
  );

  const tiles: { c: number; r: number }[] = [];
  const trees: { depth: number; x: number; y: number; s: number; v: number }[] = [];
  const props: { depth: number; x: number; y: number; kind: 'tree' | 'rock' | 'flower' }[] = [];
  for (let c = -RING; c < GRID + RING; c++) {
    for (let r = -RING; r < GRID + RING; r++) {
      const inBoard = c >= 0 && r >= 0 && c < GRID && r < GRID;
      const unlocked = c >= off && c < off + land && r >= off && r < off + land;
      const h = tileHash(c + 40, r + 40);
      const [cx, cy] = place(c, r);
      if (unlocked) {
        tiles.push({ c, r });
        if (!occupied.has(`${c},${r}`) && h < 14) {
          props.push({
            depth: c + r,
            x: cx,
            y: cy,
            kind: h < 6 ? 'tree' : h < 10 ? 'rock' : 'flower',
          });
        }
      } else {
        if (h < (inBoard ? 78 : 88)) {
          trees.push({
            depth: c + r,
            x: cx + (((h * 37) % 100) / 100 - 0.5) * TILE_W * 0.35,
            y: cy + (((h * 53) % 100) / 100 - 0.5) * TILE_H * 0.35,
            s: TILE_W * (1.0 + ((h * 7) % 10) / 40),
            v: h,
          });
        }
        if (inBoard) tiles.push({ c, r });
      }
    }
  }
  tiles.sort((a, b) => a.c + a.r - (b.c + b.r));
  trees.sort((a, b) => a.depth - b.depth);
  props.sort((a, b) => a.depth - b.depth);

  for (const { c, r } of tiles) {
    const [cx, cy] = place(c, r);
    const d = diamond(cx, cy);
    const unlocked = c >= off && c < off + land && r >= off && r < off + land;
    if (!unlocked) {
      pen.poly(d, theme.wild);
      continue;
    }
    pen.poly(d, (c + r) % 2 === 0 ? theme.tileA : theme.tileB);
    pen.line(d[3], d[0], 'rgba(255,255,255,0.18)', 1);
    pen.line(d[0], d[1], 'rgba(255,255,255,0.18)', 1);
  }
  drawFence(pen, off, land);
  for (const p of props) drawProp(pen, themeId, p.kind, p.x, p.y, TILE_W);
  for (const t of trees) drawTree(pen, themeId, t.x, t.y, t.s, t.v);

  return recorder.finishRecordingAsPicture();
}

interface Props {
  themeId: KingdomTheme;
  land: number;
  /** Occupied tiles as a sorted "col,row;..." string (keeps the memo stable). */
  occupiedKey: string;
}

export const SkiaTerrain = memo(function SkiaTerrain({ themeId, land, occupiedKey }: Props) {
  const picture = useMemo(
    () => recordTerrain(themeId, land, new Set(occupiedKey ? occupiedKey.split(';') : [])),
    [themeId, land, occupiedKey],
  );
  return (
    <Canvas
      style={{ width: W, height: WORLD_H, position: 'absolute', left: 0, top: 0 }}
      pointerEvents="none"
    >
      <Picture picture={picture} />
    </Canvas>
  );
});
