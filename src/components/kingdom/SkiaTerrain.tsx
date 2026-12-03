import {
  BlendMode,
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
import { buildEnvironment, rotateTile } from './model3d/env3d';
import { projectMesh } from './model3d/project';
import { toSkiaVertices } from './model3d/vertices';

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

/** Records the whole static ground into a Skia picture. Exported for tests. */
export function recordTerrain(
  themeId: KingdomTheme,
  land: number,
  occupied: Set<string>,
  rotation = 0,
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

  // wild ground inside the board stays flat; the raised land, fence and trees are real 3D geometry
  for (let c = 0; c < GRID; c++) {
    for (let r = 0; r < GRID; r++) {
      if (c >= off && c < off + land && r >= off && r < off + land) continue;
      const [dc, dr] = rotateTile(c, r, rotation);
      const [cx, cy] = place(dc, dr);
      pen.poly(diamond(cx, cy), theme.wild);
    }
  }
  const env = buildEnvironment(themeId, land, occupied, rotation);
  const vertexPaint = Skia.Paint();
  const ox = W / 2;
  const oy = WORLD_H / 2 - ((GRID - 1) * TILE_H) / 2;
  const draw = (mesh: typeof env.ground, maxEdge: number) => {
    const verts = toSkiaVertices(projectMesh(mesh, 0, false, TILE_W, maxEdge), ox, oy);
    if (verts) canvas.drawVertices(verts, BlendMode.Dst, vertexPaint);
  };
  draw(env.ground, 2);
  // soft ground shadows under trees and rocks (flat ovals on the grass)
  for (const sh of env.shadows) {
    pen.oval(
      ox + (sh.x - sh.z) * (TILE_W / 2),
      oy + (sh.x + sh.z) * (TILE_H / 2),
      sh.r * TILE_W * 0.95,
      sh.r * TILE_H * 0.95,
      'rgba(10,40,10,0.22)',
    );
  }
  draw(env.props, 0.5);

  return recorder.finishRecordingAsPicture();
}

interface Props {
  themeId: KingdomTheme;
  land: number;
  /** Occupied tiles as a sorted "col,row;..." string (keeps the memo stable). */
  occupiedKey: string;
  rotation?: number;
}

export const SkiaTerrain = memo(function SkiaTerrain({
  themeId,
  land,
  occupiedKey,
  rotation = 0,
}: Props) {
  const picture = useMemo(
    () =>
      recordTerrain(themeId, land, new Set(occupiedKey ? occupiedKey.split(';') : []), rotation),
    [themeId, land, occupiedKey, rotation],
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
