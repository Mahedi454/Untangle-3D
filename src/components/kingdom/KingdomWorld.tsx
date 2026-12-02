import { memo, useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { Brand, shade } from '../../constants/colors';
import {
  getBuilding,
  getTheme,
  type BuildingType,
  type KingdomTheme,
  type ThemeDef,
} from '../../constants/buildings';
import { Fonts } from '../../constants/typography';
import { CONNECTS_WALLS } from '../../constants/buildings';
import { GRID, footprint, landSize, wallLinks } from '../../engine/kingdomEngine';
import type { KingdomState } from '../../types/user.types';
import { BuildingArt } from './BuildingArt';
import { SkiaTerrain } from './SkiaTerrain';
import { SkiaBuildings, type BuildingItem } from './model3d/SkiaBuildings';
import { getMesh, hasModel, useBuildingModels } from './model3d/loader';
import { Prop, tileHash } from './WorldProps';

type Pt = [number, number];
const P = (pts: Pt[]) => pts.map((p) => `${p[0]},${p[1]}`).join(' ');

/** Pixel width of one tile diamond at zoom 1. */
export const TILE_W = 64;
/** Buildings are drawn a little smaller than their tile so they sit inside the grid and stay readable. */
const BUILDING_SCALE = 0.8;
const TILE_H = TILE_W / 2;
/** The 3D models fill a larger part of their tiles than the old 2D art did, so they are drawn bigger. */
const MODEL_SCALE = 1.1;
/** Extra rows/columns of forest drawn around the 15x15 board. */
const RING = 2;

/** The map is much taller than the board so there is forest above and below, never bare ground. */
export function worldSize(): { W: number; H: number } {
  const n = GRID + RING * 2;
  return { W: n * TILE_W, H: 1100 };
}

type Rot = 0 | 1 | 2 | 3;

/** World pixel position of a board tile (col,row may be fractional), for the default view. */
export function worldPoint(col: number, row: number): [number, number] {
  const { W, H } = worldSize();
  return [W / 2 + (col - row) * (TILE_W / 2), H / 2 + (col + row - (GRID - 1)) * (TILE_H / 2)];
}

/** Turns board coordinates (may be outside the board) for the view rotation. */
function rotate(c: number, r: number, rotation: Rot): [number, number] {
  const N = GRID;
  switch (rotation) {
    case 1:
      return [N - 1 - r, c];
    case 2:
      return [N - 1 - c, N - 1 - r];
    case 3:
      return [r, N - 1 - c];
    default:
      return [c, r];
  }
}

/** Ground centre of a display position in world pixels. */
function place(dc: number, dr: number): Pt {
  const { W, H } = worldSize();
  return [W / 2 + (dc - dr) * (TILE_W / 2), H / 2 + (dc + dr - (GRID - 1)) * (TILE_H / 2)];
}

function diamondAt(cx: number, cy: number, scale = 1): Pt[] {
  return [
    [cx, cy - (TILE_H / 2) * scale],
    [cx + (TILE_W / 2) * scale, cy],
    [cx, cy + (TILE_H / 2) * scale],
    [cx - (TILE_W / 2) * scale, cy],
  ];
}

/** A cheap forest tree: shadow + two crowns (kept light because there are hundreds). */
function Tree({
  theme,
  cx,
  cy,
  s,
  variant,
}: {
  theme: ThemeDef;
  cx: number;
  cy: number;
  s: number;
  variant: number;
}) {
  const id = theme.id;
  if (id === 'snow') {
    return (
      <G>
        <Ellipse cx={cx} cy={cy + s * 0.04} rx={s * 0.16} ry={s * 0.06} fill="rgba(0,0,0,0.16)" />
        <Polygon
          points={P([
            [cx - s * 0.17, cy],
            [cx + s * 0.17, cy],
            [cx, cy - s * 0.3],
          ])}
          fill="#2E8F6A"
        />
        <Polygon
          points={P([
            [cx - s * 0.12, cy - s * 0.16],
            [cx + s * 0.12, cy - s * 0.16],
            [cx, cy - s * 0.42],
          ])}
          fill="#3AA77C"
        />
        <Polygon
          points={P([
            [cx - s * 0.06, cy - s * 0.33],
            [cx + s * 0.06, cy - s * 0.33],
            [cx, cy - s * 0.42],
          ])}
          fill="#fff"
        />
      </G>
    );
  }
  if (id === 'desert') {
    return (
      <G>
        <Ellipse cx={cx} cy={cy + s * 0.04} rx={s * 0.14} ry={s * 0.055} fill="rgba(0,0,0,0.16)" />
        <Rect
          x={cx - s * 0.035}
          y={cy - s * 0.3}
          width={s * 0.07}
          height={s * 0.32}
          rx={s * 0.035}
          fill="#4DA05E"
        />
        <Rect
          x={cx - s * 0.13}
          y={cy - s * 0.2}
          width={s * 0.055}
          height={s * 0.14}
          rx={s * 0.027}
          fill="#4DA05E"
        />
        <Rect
          x={cx + s * 0.075}
          y={cy - s * 0.24}
          width={s * 0.055}
          height={s * 0.14}
          rx={s * 0.027}
          fill="#4DA05E"
        />
      </G>
    );
  }
  if (id === 'candy') {
    return (
      <G>
        <Ellipse cx={cx} cy={cy + s * 0.04} rx={s * 0.14} ry={s * 0.055} fill="rgba(0,0,0,0.14)" />
        <Rect
          x={cx - s * 0.02}
          y={cy - s * 0.24}
          width={s * 0.04}
          height={s * 0.28}
          fill="#FFF3F8"
        />
        <Circle cx={cx} cy={cy - s * 0.3} r={s * 0.14} fill={variant % 2 ? '#FF5C9D' : '#B58CFF'} />
        <Circle cx={cx} cy={cy - s * 0.3} r={s * 0.08} fill="#FFE3F0" />
      </G>
    );
  }
  const dark = variant % 2 ? '#2F6B21' : '#2A6120';
  const mid = variant % 2 ? '#3E8A2E' : '#3A8029';
  return (
    <G>
      <Ellipse
        cx={cx + s * 0.03}
        cy={cy + s * 0.04}
        rx={s * 0.2}
        ry={s * 0.07}
        fill="rgba(0,0,0,0.2)"
      />
      <Circle cx={cx} cy={cy - s * 0.16} r={s * 0.17} fill={dark} />
      <Circle cx={cx - s * 0.08} cy={cy - s * 0.24} r={s * 0.12} fill={mid} />
      <Circle cx={cx + s * 0.07} cy={cy - s * 0.27} r={s * 0.11} fill={mid} />
    </G>
  );
}

/** Wooden fence around the cleared land, so the edge of your village is crisp. */
function Fence({ land, off, rotation }: { land: number; off: number; rotation: Rot }) {
  const a = rotate(off, off, rotation);
  const b = rotate(off + land - 1, off + land - 1, rotation);
  const lo = Math.min(a[0], b[0]);
  const hi = Math.max(a[0], b[0]);
  const [tx, ty] = place(lo, lo);
  const [rx, ry] = place(hi, lo);
  const [bx, by] = place(hi, hi);
  const [lx, ly] = place(lo, hi);
  const T: Pt = [tx, ty - TILE_H / 2];
  const R: Pt = [rx + TILE_W / 2, ry];
  const B: Pt = [bx, by + TILE_H / 2];
  const L: Pt = [lx - TILE_W / 2, ly];
  const lerp = (p: Pt, q: Pt, t: number): Pt => [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
  ];
  const edges: [Pt, Pt][] = [
    [T, R],
    [R, B],
    [B, L],
    [L, T],
  ];
  const lift = TILE_W * 0.07;
  return (
    <G>
      {edges.map(([p, q], i) => (
        <G key={i}>
          <Line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="rgba(0,0,0,0.18)" strokeWidth={5} />
          <Line
            x1={p[0]}
            y1={p[1] - lift}
            x2={q[0]}
            y2={q[1] - lift}
            stroke="#B07A3F"
            strokeWidth={3}
          />
          <Line
            x1={p[0]}
            y1={p[1] - lift * 0.4}
            x2={q[0]}
            y2={q[1] - lift * 0.4}
            stroke="#8A5F2E"
            strokeWidth={2}
          />
          {Array.from({ length: land + 1 }, (_, k) => {
            const pt = lerp(p, q, k / land);
            return (
              <Rect
                key={k}
                x={pt[0] - 2}
                y={pt[1] - lift * 1.5}
                width={4}
                height={lift * 1.7}
                fill="#6B4A22"
              />
            );
          })}
        </G>
      ))}
    </G>
  );
}

const CANOPY: Record<KingdomTheme, [string, string, string]> = {
  meadow: ['#2F6B21', '#33742A', '#3A8029'],
  desert: ['#AE9150', '#BDA05C', '#A58847'],
  snow: ['#7F9FC2', '#93B1D1', '#6F90B4'],
  candy: ['#CC6C9F', '#DC82B2', '#C25A90'],
};

/**
 * Cheap, dense forest canopy for the area outside the 15x15 board: single round blobs on a jittered
 * grid, so every pixel of the screen is covered at any zoom without drawing thousands of trees.
 */
const Canopy = memo(function Canopy({ themeId }: { themeId: KingdomTheme }) {
  const { W, H } = worldSize();
  const colors = CANOPY[themeId];
  const blobs = useMemo(() => {
    const n = GRID + RING * 2;
    const halfW = (n * TILE_W) / 2;
    const halfH = (n * TILE_H) / 2;
    const step = 48;
    const out: { x: number; y: number; r: number; c: number }[] = [];
    for (let y = 0; y <= H + step; y += step * 0.72) {
      for (let x = -step; x <= W + step; x += step) {
        const h = tileHash(Math.round(x / 7) + 11, Math.round(y / 7) + 5);
        const px = x + (h % 16) - 8 + (Math.round(y / (step * 0.72)) % 2 ? step / 2 : 0);
        const py = y + ((h * 3) % 14) - 7;
        // skip the diamond that is already covered by the detailed forest
        const inside =
          Math.abs(px - W / 2) / (halfW + TILE_W) + Math.abs(py - H / 2) / (halfH + TILE_H) < 1;
        if (inside) continue;
        out.push({ x: px, y: py, r: 21 + (h % 9), c: h % 3 });
      }
    }
    return out;
  }, [W, H]);
  return (
    <G>
      {blobs.map((b, i) => (
        <Circle key={i} cx={b.x} cy={b.y} r={b.r} fill={colors[b.c]} />
      ))}
    </G>
  );
});

interface TerrainProps {
  themeId: KingdomTheme;
  /** Side length of the unlocked land. */
  land: number;
  rotation: Rot;
  /** Occupied tiles as a sorted "col,row;..." string (keeps the memo stable). */
  occupiedKey: string;
}

/** Ground, forest and decorations. Static while you play, so it is drawn once and memoised. */
const Terrain = memo(function Terrain({ themeId, land, rotation, occupiedKey }: TerrainProps) {
  const theme = getTheme(themeId);
  const { W, H } = worldSize();
  const off = Math.floor((GRID - land) / 2);
  const occupied = useMemo(() => new Set(occupiedKey ? occupiedKey.split(';') : []), [occupiedKey]);

  const { tiles, trees, props } = useMemo(() => {
    const tiles: { dc: number; dr: number; col: number; row: number }[] = [];
    const trees: { depth: number; x: number; y: number; s: number; v: number }[] = [];
    const props: { depth: number; x: number; y: number; kind: 'tree' | 'rock' | 'flower' }[] = [];
    for (let c = -RING; c < GRID + RING; c++) {
      for (let r = -RING; r < GRID + RING; r++) {
        const [dc, dr] = rotate(c, r, rotation);
        const inBoard = c >= 0 && r >= 0 && c < GRID && r < GRID;
        const unlocked = c >= off && c < off + land && r >= off && r < off + land;
        const h = tileHash(c + 40, r + 40);
        const [cx, cy] = place(dc, dr);
        if (unlocked) {
          tiles.push({ dc, dr, col: c, row: r });
          if (!occupied.has(`${c},${r}`) && h < 14) {
            props.push({
              depth: dc + dr,
              x: cx,
              y: cy,
              kind: h < 6 ? 'tree' : h < 10 ? 'rock' : 'flower',
            });
          }
        } else {
          // wild land (inside the board) and the surrounding forest
          const density = inBoard ? 78 : 88;
          if (h < density) {
            const jx = (((h * 37) % 100) / 100 - 0.5) * TILE_W * 0.35;
            const jy = (((h * 53) % 100) / 100 - 0.5) * TILE_H * 0.35;
            trees.push({
              depth: dc + dr,
              x: cx + jx,
              y: cy + jy,
              s: TILE_W * (1.0 + ((h * 7) % 10) / 40),
              v: h,
            });
          }
          if (inBoard) tiles.push({ dc, dr, col: c, row: r });
        }
      }
    }
    tiles.sort((a, b) => a.dc + a.dr - (b.dc + b.dr));
    trees.sort((a, b) => a.depth - b.depth);
    props.sort((a, b) => a.depth - b.depth);
    return { tiles, trees, props };
  }, [land, off, rotation, occupied]);

  // outer ground diamond
  const lo = -RING;
  const hi = GRID - 1 + RING;
  const [tx, ty] = place(lo, lo);
  const [rx, ry] = place(hi, lo);
  const [bx, by] = place(hi, hi);
  const [lx, ly] = place(lo, hi);
  const outer: Pt[] = [
    [tx, ty - TILE_H / 2],
    [rx + TILE_W / 2, ry],
    [bx, by + TILE_H / 2],
    [lx - TILE_W / 2, ly],
  ];

  return (
    <G>
      <Rect x={0} y={0} width={W} height={H} fill={theme.ground} />
      <Canopy themeId={themeId} />
      <Polygon points={P(outer)} fill={shade(theme.ground, -0.08)} />
      {tiles.map(({ dc, dr, col, row }) => {
        const [cx, cy] = place(dc, dr);
        const unlocked = col >= off && col < off + land && row >= off && row < off + land;
        const d = diamondAt(cx, cy);
        if (!unlocked) {
          return <Polygon key={`${col},${row}`} points={P(d)} fill={theme.wild} />;
        }
        const fill = (col + row) % 2 === 0 ? theme.tileA : theme.tileB;
        return (
          <G key={`${col},${row}`}>
            <Polygon points={P(d)} fill={fill} />
            <Line
              x1={d[3][0]}
              y1={d[3][1]}
              x2={d[0][0]}
              y2={d[0][1]}
              stroke="rgba(255,255,255,0.18)"
              strokeWidth={1}
            />
            <Line
              x1={d[0][0]}
              y1={d[0][1]}
              x2={d[1][0]}
              y2={d[1][1]}
              stroke="rgba(255,255,255,0.18)"
              strokeWidth={1}
            />
          </G>
        );
      })}
      <Fence land={land} off={off} rotation={rotation} />
      {props.map((p, i) => (
        <Prop key={`p${i}`} theme={themeId} kind={p.kind} cx={p.x} cy={p.y} s={TILE_W} />
      ))}
      {trees.map((t, i) => (
        <Tree key={`t${i}`} theme={theme} cx={t.x} cy={t.y} s={t.s} variant={t.v} />
      ))}
    </G>
  );
});

interface Props {
  kingdom: KingdomState;
  kingdomLevel: number;
  selectedUid: string | null;
  /** Anchor tiles ("col,row") where the building being placed / moved may go. */
  highlight: Set<string> | null;
  ghostType: BuildingType | null;
  /** Coins waiting per factory uid. */
  pending: Record<string, number>;
  /** Buildings with a builder at work: kind and a ready-made time label. */
  jobs?: Record<string, { kind: 'build' | 'upgrade'; label: string }>;
  /** Where the building being placed would stand (waiting for Confirm). */
  preview?: { type: BuildingType; col: number; row: number } | null;
  rotation?: Rot;
  /** Draw the ground with the GPU renderer (default). Tests and previews use the SVG version. */
  gpu?: boolean;
  /** Draw buildings as real 3D models (GLB) when available (default). Tests and previews use the 2D art. */
  models3d?: boolean;
  onTilePress: (col: number, row: number) => void;
  onBuildingPress: (uid: string) => void;
}

/**
 * The village: an isometric landscape of grass land surrounded by forest. Buildings sit on the
 * unlocked land; the rest of the board is wild until the kingdom levels up. Drawn in world pixels
 * (see worldSize) so the screen can pan and zoom it.
 */
function KingdomWorldBase({
  kingdom,
  kingdomLevel,
  selectedUid,
  highlight,
  ghostType,
  pending,
  jobs,
  preview,
  rotation = 0,
  gpu = true,
  models3d = true,
  onTilePress,
  onBuildingPress,
}: Props) {
  const { W, H } = worldSize();
  const land = landSize(kingdomLevel);
  const off = Math.floor((GRID - land) / 2);

  const occupiedKey = useMemo(() => {
    const cells: string[] = [];
    for (const b of kingdom.buildings) {
      for (const c of footprint(b.type, b.col, b.row)) cells.push(`${c.col},${c.row}`);
    }
    return cells.sort().join(';');
  }, [kingdom.buildings]);

  const sorted = useMemo(() => {
    const depth = (b: (typeof kingdom.buildings)[number]) => {
      const def = getBuilding(b.type);
      const [dc, dr] = rotate(b.col + (def.w - 1) / 2, b.row + (def.h - 1) / 2, rotation);
      return dc + dr;
    };
    return [...kingdom.buildings].sort((a, b) => depth(a) - depth(b));
  }, [kingdom.buildings, rotation]);

  const unlockedTiles = useMemo(() => {
    const out: { col: number; row: number; depth: number }[] = [];
    for (let c = off; c < off + land; c++) {
      for (let r = off; r < off + land; r++) {
        const [dc, dr] = rotate(c, r, rotation);
        out.push({ col: c, row: r, depth: dc + dr });
      }
    }
    return out.sort((a, b) => a.depth - b.depth);
  }, [off, land, rotation]);

  const tileCentre = (col: number, row: number): Pt => {
    const [dc, dr] = rotate(col, row, rotation);
    return place(dc, dr);
  };

  // Buildings standing in front of the selected one fade out, so nothing selected stays hidden.
  const selB = selectedUid ? kingdom.buildings.find((b) => b.uid === selectedUid) : undefined;
  const selInfo = selB
    ? (() => {
        const d = getBuilding(selB.type);
        return { c: tileCentre(selB.col + (d.w - 1) / 2, selB.row + (d.h - 1) / 2), w: d.w };
      })()
    : null;

  const isInFront = (b: (typeof kingdom.buildings)[number], sel: { c: Pt; w: number }) => {
    const d = getBuilding(b.type);
    const c = tileCentre(b.col + (d.w - 1) / 2, b.row + (d.h - 1) / 2);
    const dy = c[1] - sel.c[1];
    return dy > 0 && dy < TILE_W * 1.4 && Math.abs(c[0] - sel.c[0]) < TILE_W * 0.5 * (d.w + sel.w);
  };

  const useGpu = gpu && rotation === 0;

  // 3D models: loaded on demand; a building keeps its 2D art until its model is ready.
  const wanted = useMemo(() => {
    const list = kingdom.buildings.map((b) => ({ type: b.type, level: b.level }));
    if (preview) list.push({ type: preview.type, level: 1 });
    return list;
  }, [kingdom.buildings, preview]);
  const modelVersion = useBuildingModels(wanted, models3d);
  const is3d = (type: string, level: number) =>
    models3d && hasModel(type, level) && !!getMesh(type, level);
  const items3d = useMemo<BuildingItem[]>(() => {
    if (!models3d) return [];
    const out: BuildingItem[] = [];
    for (const b of sorted) {
      if (!is3d(b.type, b.level)) continue;
      const def = getBuilding(b.type);
      const [cx, cy] = tileCentre(b.col + (def.w - 1) / 2, b.row + (def.h - 1) / 2);
      const faded = selInfo && selB && b.uid !== selB.uid && isInFront(b, selInfo);
      out.push({
        uid: b.uid,
        type: b.type,
        level: b.level,
        flip: b.flip,
        cx,
        cy,
        w: def.w,
        alpha: faded ? 0.28 : jobs?.[b.uid]?.kind === 'build' ? 0.5 : 1,
        selected: b.uid === selectedUid,
      });
    }
    if (preview && is3d(preview.type, 1)) {
      const def = getBuilding(preview.type);
      const [cx, cy] = tileCentre(preview.col + (def.w - 1) / 2, preview.row + (def.h - 1) / 2);
      out.push({
        uid: 'preview',
        type: preview.type,
        level: 1,
        flip: false,
        cx,
        cy,
        w: def.w,
        alpha: 0.85,
        selected: false,
        ghost: true,
      });
    }
    return out;
  }, [
    models3d,
    sorted,
    modelVersion,
    selectedUid,
    selB,
    selInfo,
    jobs,
    preview,
    rotation,
    off,
    land,
  ]);

  const has3d = items3d.length > 0;
  const separateTerrain = !useGpu && has3d;
  const on3d = (uid: string) => has3d && items3d.some((i) => i.uid === uid);

  const content = (
    <Svg width={W} height={H}>
      {useGpu || separateTerrain ? null : (
        <Terrain
          themeId={kingdom.theme}
          land={land}
          rotation={rotation}
          occupiedKey={occupiedKey}
        />
      )}

      {/* tap targets for every land tile, plus the placement highlights */}
      {unlockedTiles.map(({ col, row }) => {
        const key = `${col},${row}`;
        const [cx, cy] = tileCentre(col, row);
        const valid = highlight?.has(key) ?? false;
        return valid ? (
          <Polygon
            key={key}
            points={P(diamondAt(cx, cy, 0.92))}
            fill="rgba(255,255,255,0.45)"
            stroke="#fff"
            strokeWidth={2.5}
            onPress={() => onTilePress(col, row)}
          />
        ) : (
          <Polygon
            key={key}
            points={P(diamondAt(cx, cy))}
            fill="rgba(255,255,255,0.001)"
            onPress={() => onTilePress(col, row)}
          />
        );
      })}

      {ghostType && getBuilding(ghostType).w > 1 && highlight
        ? [...highlight].map((key) => {
            const [c, r] = key.split(',').map(Number);
            return (
              <G key={`g${key}`}>
                {footprint(ghostType, c, r)
                  .slice(1)
                  .map((cell) => {
                    const [cx, cy] = tileCentre(cell.col, cell.row);
                    return (
                      <Polygon
                        key={`${cell.col},${cell.row}`}
                        points={P(diamondAt(cx, cy, 0.92))}
                        fill="rgba(255,255,255,0.28)"
                        stroke="#fff"
                        strokeWidth={1.5}
                        onPress={() => onTilePress(c, r)}
                      />
                    );
                  })}
              </G>
            );
          })
        : null}

      {sorted.map((b) => {
        const def = getBuilding(b.type);
        const [cx, cy] = tileCentre(b.col + (def.w - 1) / 2, b.row + (def.h - 1) / 2);
        const selected = b.uid === selectedUid;
        const coins = pending[b.uid] ?? 0;
        const ring: Pt[] = [
          [cx, cy - (TILE_H * def.w) / 2],
          [cx + (TILE_W * def.w) / 2, cy],
          [cx, cy + (TILE_H * def.w) / 2],
          [cx - (TILE_W * def.w) / 2, cy],
        ];
        return (
          <G
            key={b.uid}
            opacity={selInfo && selB && b.uid !== selB.uid && isInFront(b, selInfo) ? 0.28 : 1}
            onPress={() => onBuildingPress(b.uid)}
          >
            {on3d(b.uid) ? (
              <Polygon
                points={P([
                  [cx, cy - (TILE_H * def.w) / 2],
                  [cx + (TILE_W * def.w) / 2, cy],
                  [cx + (TILE_W * def.w) / 2, cy - TILE_W * 0.55 * def.w],
                  [cx, cy - TILE_W * 0.85 * def.w],
                  [cx - (TILE_W * def.w) / 2, cy - TILE_W * 0.55 * def.w],
                  [cx - (TILE_W * def.w) / 2, cy],
                  [cx, cy + (TILE_H * def.w) / 2],
                ])}
                fill="rgba(255,255,255,0.001)"
              />
            ) : (
              <>
                <Ellipse
                  cx={cx + TILE_W * 0.03}
                  cy={cy + TILE_H * 0.1}
                  rx={TILE_W * def.w * 0.4}
                  ry={TILE_W * def.w * 0.2}
                  fill="rgba(0,0,0,0.25)"
                />
                {selected ? (
                  <Polygon
                    points={P(ring)}
                    fill="rgba(255,200,87,0.28)"
                    stroke={Brand.accent}
                    strokeWidth={3}
                  />
                ) : null}
                <G opacity={jobs?.[b.uid]?.kind === 'build' ? 0.5 : 1}>
                  <BuildingArt
                    type={b.type}
                    level={b.level}
                    flip={b.flip}
                    cx={cx}
                    cy={cy}
                    tw={TILE_W * def.w * BUILDING_SCALE}
                    links={CONNECTS_WALLS.includes(b.type) ? wallLinks(kingdom, b) : 0}
                  />
                </G>
              </>
            )}
            {jobs?.[b.uid] ? (
              <G>
                <Rect
                  x={cx - TILE_W * 0.42}
                  y={cy - TILE_W * 0.82}
                  width={TILE_W * 0.84}
                  height={TILE_W * 0.26}
                  rx={TILE_W * 0.13}
                  fill="#10152B"
                  stroke={jobs[b.uid].kind === 'build' ? Brand.accent : Brand.cyan}
                  strokeWidth={2}
                />
                <SvgText
                  x={cx}
                  y={cy - TILE_W * 0.82 + TILE_W * 0.18}
                  fontSize={TILE_W * 0.15}
                  fontFamily={Fonts.headingExtra}
                  fill="#fff"
                  textAnchor="middle"
                >
                  {jobs[b.uid].label}
                </SvgText>
              </G>
            ) : null}
            {def.maxLevel > 3 ? (
              <G>
                <Circle
                  cx={cx}
                  cy={cy + TILE_H * 0.5 * def.h}
                  r={TILE_W * 0.1}
                  fill={Brand.accent}
                  stroke="rgba(0,0,0,0.3)"
                  strokeWidth={1.2}
                />
                <SvgText
                  x={cx}
                  y={cy + TILE_H * 0.5 * def.h + TILE_W * 0.04}
                  fontSize={TILE_W * 0.12}
                  fontFamily={Fonts.headingExtra}
                  fill="#4A3600"
                  textAnchor="middle"
                >
                  {b.level}
                </SvgText>
              </G>
            ) : b.level > 1 ? (
              Array.from({ length: b.level - 1 }, (_, i) => (
                <Circle
                  key={i}
                  cx={cx - (b.level - 2) * TILE_W * 0.06 + i * TILE_W * 0.12}
                  cy={cy + TILE_H * 0.45 * def.h}
                  r={TILE_W * 0.035}
                  fill={Brand.accent}
                  stroke="rgba(0,0,0,0.25)"
                  strokeWidth={1}
                />
              ))
            ) : null}
            {coins > 0 ? (
              <G>
                <Circle
                  cx={cx}
                  cy={cy - TILE_W * 0.66}
                  r={TILE_W * 0.14}
                  fill={Brand.accent}
                  stroke="#fff"
                  strokeWidth={2.5}
                />
                <SvgText
                  x={cx}
                  y={cy - TILE_W * 0.66 + TILE_W * 0.05}
                  fontSize={TILE_W * 0.14}
                  fontFamily={Fonts.headingExtra}
                  fill="#4A3600"
                  textAnchor="middle"
                >
                  {coins > 99 ? '99+' : coins}
                </SvgText>
              </G>
            ) : null}
          </G>
        );
      })}

      {preview
        ? (() => {
            const def = getBuilding(preview.type);
            const [cx, cy] = tileCentre(
              preview.col + (def.w - 1) / 2,
              preview.row + (def.h - 1) / 2,
            );
            return (
              <G pointerEvents="none">
                <Polygon
                  points={P([
                    [cx, cy - (TILE_H * def.w) / 2],
                    [cx + (TILE_W * def.w) / 2, cy],
                    [cx, cy + (TILE_H * def.w) / 2],
                    [cx - (TILE_W * def.w) / 2, cy],
                  ])}
                  fill="rgba(80,230,140,0.4)"
                  stroke="#5BE08C"
                  strokeWidth={3}
                />
                <G opacity={0.85}>
                  <BuildingArt
                    type={preview.type}
                    level={1}
                    flip={false}
                    cx={cx}
                    cy={cy}
                    tw={TILE_W * def.w * BUILDING_SCALE}
                  />
                </G>
              </G>
            );
          })()
        : null}
    </Svg>
  );

  if (!useGpu && !has3d) return content;
  return (
    <View style={{ width: W, height: H }}>
      {useGpu ? (
        <SkiaTerrain themeId={kingdom.theme} land={land} occupiedKey={occupiedKey} />
      ) : separateTerrain ? (
        <Svg
          width={W}
          height={H}
          style={{ position: 'absolute', left: 0, top: 0 }}
          pointerEvents="none"
        >
          <Terrain
            themeId={kingdom.theme}
            land={land}
            rotation={rotation}
            occupiedKey={occupiedKey}
          />
        </Svg>
      ) : null}
      {has3d ? (
        <SkiaBuildings
          items={items3d}
          rotation={rotation}
          width={W}
          height={H}
          tileW={TILE_W * MODEL_SCALE}
          version={modelVersion}
        />
      ) : null}
      {content}
    </View>
  );
}

export const KingdomWorld = memo(KingdomWorldBase);
