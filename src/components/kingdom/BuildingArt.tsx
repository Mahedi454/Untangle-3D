import { memo, type ReactElement } from 'react';
import { Circle, Ellipse, G, Line, Polygon, Rect } from 'react-native-svg';
import { Brand, shade } from '../../constants/colors';
import type { BuildingType } from '../../constants/buildings';
import { NODE_COLORS } from '../../constants/gameConfig';

type Pt = [number, number];
const P = (pts: Pt[]) => pts.map((p) => `${p[0]},${p[1]}`).join(' ');

interface Faces {
  top: string;
  left: string;
  right: string;
}

/** Colour set for a base colour: lit top, mid left, dark right. */
function faces(base: string): Faces {
  return { top: shade(base, 0.22), left: base, right: shade(base, -0.22) };
}

/** An isometric box standing on the ground at (cx, y) with a diamond footprint `bw` wide. */
function Prism({ cx, y, bw, bh, c }: { cx: number; y: number; bw: number; bh: number; c: Faces }) {
  const hh = bw / 4;
  const ty = y - bh;
  const T: Pt = [cx, ty - hh];
  const R: Pt = [cx + bw / 2, ty];
  const B: Pt = [cx, ty + hh];
  const L: Pt = [cx - bw / 2, ty];
  const Bg: Pt = [cx, y + hh];
  const Rg: Pt = [cx + bw / 2, y];
  const Lg: Pt = [cx - bw / 2, y];
  return (
    <G>
      <Polygon points={P([L, B, Bg, Lg])} fill={c.left} />
      <Polygon points={P([R, B, Bg, Rg])} fill={c.right} />
      <Polygon points={P([T, R, B, L])} fill={c.top} />
    </G>
  );
}

/** Pyramid roof sitting on a prism of the same width. */
function Pyramid({
  cx,
  y,
  bw,
  bh,
  rh,
  c,
}: {
  cx: number;
  y: number;
  bw: number;
  bh: number;
  rh: number;
  c: Faces;
}) {
  const hh = bw / 4;
  const ty = y - bh;
  const apex: Pt = [cx, ty - rh];
  const R: Pt = [cx + bw / 2, ty];
  const B: Pt = [cx, ty + hh];
  const L: Pt = [cx - bw / 2, ty];
  return (
    <G>
      <Polygon points={P([L, B, apex])} fill={c.left} />
      <Polygon points={P([R, B, apex])} fill={c.right} />
    </G>
  );
}

/** A rectangle on a prism face. face 'l' = left side, 'r' = right side. u: 0..1 across, v: 0..1 down. */
function FaceRect({
  cx,
  y,
  bw,
  bh,
  face,
  u0,
  u1,
  v0,
  v1,
  fill,
}: {
  cx: number;
  y: number;
  bw: number;
  bh: number;
  face: 'l' | 'r';
  u0: number;
  u1: number;
  v0: number;
  v1: number;
  fill: string;
}) {
  const hh = bw / 4;
  const ty = y - bh;
  const pt = (u: number, v: number): Pt =>
    face === 'l'
      ? [cx - bw / 2 + u * (bw / 2), ty + u * hh + v * bh]
      : [cx + bw / 2 - u * (bw / 2), ty + u * hh + v * bh];
  return <Polygon points={P([pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)])} fill={fill} />;
}

/** One wall section from the middle of the tile to the middle of its side. */
function WallSegment({
  cx,
  y,
  dx,
  dy,
  h,
  tw,
  stone,
}: {
  cx: number;
  y: number;
  dx: number;
  dy: number;
  h: number;
  tw: number;
  stone: Faces;
}) {
  const t = tw * 0.05;
  return (
    <G>
      <Polygon
        points={P([
          [cx, y],
          [cx + dx, y + dy],
          [cx + dx, y + dy - h],
          [cx, y - h],
        ])}
        fill={dx > 0 ? stone.right : stone.left}
      />
      <Polygon
        points={P([
          [cx, y - h],
          [cx + dx, y + dy - h],
          [cx + dx, y + dy - h - t],
          [cx, y - h - t],
        ])}
        fill={stone.top}
      />
    </G>
  );
}

function Flag({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <G>
      <Line x1={x} y1={y} x2={x} y2={y - size} stroke="#5B4636" strokeWidth={size * 0.06} />
      <Polygon
        points={P([
          [x, y - size],
          [x + size * 0.5, y - size * 0.82],
          [x, y - size * 0.64],
        ])}
        fill={Brand.accent}
      />
    </G>
  );
}

interface Props {
  type: BuildingType;
  level: number;
  flip: boolean;
  /** Ground centre of the footprint. */
  cx: number;
  cy: number;
  /** Diamond width of the footprint (tile width x tiles). */
  tw: number;
  /** Wall pieces: which sides touch another wall (1 N, 2 E, 4 S, 8 W). */
  links?: number;
}

function BuildingArtBase({ type, level, flip, cx, cy, tw, links = 0 }: Props) {
  const y = cy;
  const up = level >= 2;
  const max = level >= 3;
  let art: ReactElement;

  switch (type) {
    case 'garden': {
      const flowers = [
        NODE_COLORS[1],
        NODE_COLORS[2],
        NODE_COLORS[4],
        NODE_COLORS[0],
        NODE_COLORS[5],
      ];
      const spots: Pt[] = [
        [-0.18, 0.0],
        [0.14, -0.05],
        [0.0, 0.1],
        [-0.05, -0.09],
        [0.22, 0.07],
      ];
      art = (
        <G>
          <Prism cx={cx} y={y} bw={tw * 0.84} bh={tw * 0.05} c={faces('#2FBF7A')} />
          {spots.slice(0, 3 + level).map((s, i) => (
            <G key={i}>
              <Circle
                cx={cx + s[0] * tw}
                cy={y - tw * 0.1 + s[1] * tw * 0.5}
                r={tw * 0.075}
                fill="#1E9A60"
              />
              <Circle
                cx={cx + s[0] * tw}
                cy={y - tw * 0.17 + s[1] * tw * 0.5}
                r={tw * 0.045}
                fill={flowers[i % flowers.length]}
              />
            </G>
          ))}
          {max ? <Circle cx={cx} cy={y - tw * 0.24} r={tw * 0.05} fill={Brand.accent} /> : null}
        </G>
      );
      break;
    }
    case 'small_house': {
      const bh = tw * (up ? 0.42 : 0.32);
      const bw = tw * 0.6;
      art = (
        <G>
          <Prism cx={cx} y={y} bw={bw} bh={bh} c={faces('#F0DDC4')} />
          <FaceRect
            cx={cx}
            y={y}
            bw={bw}
            bh={bh}
            face="l"
            u0={0.3}
            u1={0.7}
            v0={0.25}
            v1={0.65}
            fill="#5BB6F0"
          />
          <FaceRect
            cx={cx}
            y={y}
            bw={bw}
            bh={bh}
            face="r"
            u0={0.3}
            u1={0.7}
            v0={0.25}
            v1={0.65}
            fill="#4A9ED8"
          />
          <Pyramid
            cx={cx}
            y={y}
            bw={bw * 1.12}
            bh={bh}
            rh={tw * 0.26}
            c={faces(max ? '#E7B02E' : '#E0584A')}
          />
          {up ? (
            <Prism
              cx={cx + bw * 0.22}
              y={y - bh - tw * 0.1}
              bw={tw * 0.1}
              bh={tw * 0.16}
              c={faces('#B5503E')}
            />
          ) : null}
          {max ? <Flag x={cx} y={y - bh - tw * 0.26} size={tw * 0.2} /> : null}
        </G>
      );
      break;
    }
    case 'modern_house': {
      const bw = tw * 0.66;
      const bh = tw * 0.3;
      art = (
        <G>
          <Prism cx={cx} y={y} bw={bw} bh={bh} c={faces('#E9EDF5')} />
          <FaceRect
            cx={cx}
            y={y}
            bw={bw}
            bh={bh}
            face="l"
            u0={0.12}
            u1={0.88}
            v0={0.3}
            v1={0.6}
            fill="#3E7BD8"
          />
          <FaceRect
            cx={cx}
            y={y}
            bw={bw}
            bh={bh}
            face="r"
            u0={0.12}
            u1={0.88}
            v0={0.3}
            v1={0.6}
            fill="#336BC0"
          />
          <Prism
            cx={cx}
            y={y - bh}
            bw={bw * 0.72}
            bh={tw * (up ? 0.24 : 0.16)}
            c={faces('#B9C4DA')}
          />
          {up ? (
            <FaceRect
              cx={cx}
              y={y - bh}
              bw={bw * 0.72}
              bh={tw * 0.24}
              face="l"
              u0={0.15}
              u1={0.85}
              v0={0.3}
              v1={0.65}
              fill="#3E7BD8"
            />
          ) : null}
          {max ? <Circle cx={cx} cy={y - bh - tw * 0.3} r={tw * 0.04} fill={Brand.cyan} /> : null}
        </G>
      );
      break;
    }
    case 'coin_factory': {
      const bw = tw * 0.66;
      const bh = tw * (up ? 0.34 : 0.28);
      art = (
        <G>
          <Prism cx={cx} y={y} bw={bw} bh={bh} c={faces('#8FA3C4')} />
          <FaceRect
            cx={cx}
            y={y}
            bw={bw}
            bh={bh}
            face="l"
            u0={0.2}
            u1={0.8}
            v0={0.35}
            v1={0.8}
            fill="#556A92"
          />
          <Prism
            cx={cx + bw * 0.22}
            y={y - bh * 0.9}
            bw={tw * 0.16}
            bh={tw * 0.3}
            c={faces('#B35A47')}
          />
          <Circle
            cx={cx + bw * 0.22}
            cy={y - bh - tw * 0.36}
            r={tw * 0.05}
            fill="rgba(255,255,255,0.7)"
          />
          <Circle
            cx={cx + bw * 0.3}
            cy={y - bh - tw * 0.46}
            r={tw * 0.04}
            fill="rgba(255,255,255,0.5)"
          />
          <Circle
            cx={cx - bw * 0.1}
            cy={y - bh - tw * 0.09}
            r={tw * 0.09}
            fill={Brand.accent}
            stroke={Brand.accentDark}
            strokeWidth={tw * 0.02}
          />
          {max ? (
            <Circle
              cx={cx - bw * 0.1}
              cy={y - bh - tw * 0.09}
              r={tw * 0.04}
              fill="rgba(255,255,255,0.7)"
            />
          ) : null}
        </G>
      );
      break;
    }
    case 'puzzle_tower': {
      const blocks = 3 + level;
      const parts: ReactElement[] = [];
      let top = y;
      for (let i = 0; i < blocks; i++) {
        const bw = tw * (0.6 - i * 0.07);
        const bh = tw * 0.14;
        parts.push(
          <Prism
            key={i}
            cx={cx}
            y={top}
            bw={bw}
            bh={bh}
            c={faces(NODE_COLORS[(i + 3) % NODE_COLORS.length])}
          />,
        );
        top -= bh;
      }
      art = (
        <G>
          {parts}
          <Circle
            cx={cx}
            cy={top - tw * 0.06}
            r={tw * 0.07}
            fill={max ? Brand.accent : Brand.cyan}
          />
          <Circle
            cx={cx - tw * 0.02}
            cy={top - tw * 0.08}
            r={tw * 0.025}
            fill="rgba(255,255,255,0.7)"
          />
        </G>
      );
      break;
    }
    case 'crystal_tower': {
      const h = tw * (0.62 + level * 0.08);
      const w = tw * 0.2;
      const top: Pt = [cx, y - h];
      art = (
        <G>
          <Prism cx={cx} y={y} bw={tw * 0.5} bh={tw * 0.08} c={faces('#4B4F7A')} />
          <Circle cx={cx} cy={y - tw * 0.34} r={tw * 0.3} fill="rgba(69,230,210,0.18)" />
          <Polygon
            points={P([
              [cx - w, y - tw * 0.2],
              [cx, y - tw * 0.06],
              [cx, top[1]],
            ])}
            fill="#45E6D2"
          />
          <Polygon
            points={P([
              [cx + w, y - tw * 0.2],
              [cx, y - tw * 0.06],
              [cx, top[1]],
            ])}
            fill="#1FB5C9"
          />
          <Polygon
            points={P([
              [cx - w, y - tw * 0.2],
              [cx, top[1]],
              [cx + w, y - tw * 0.2],
              [cx, y - tw * 0.3],
            ])}
            fill="#8DF5E8"
            opacity={0.85}
          />
          <Polygon
            points={P([
              [cx - w * 0.5, y - tw * 0.26],
              [cx - w * 0.1, y - tw * 0.4],
              [cx, y - tw * 0.3],
            ])}
            fill="rgba(255,255,255,0.6)"
          />
          {max ? <Circle cx={cx} cy={top[1] - tw * 0.04} r={tw * 0.04} fill="#fff" /> : null}
        </G>
      );
      break;
    }
    case 'fountain': {
      art = (
        <G>
          <Prism cx={cx} y={y} bw={tw * 0.74} bh={tw * 0.08} c={faces('#B9C4DA')} />
          <Ellipse cx={cx} cy={y - tw * 0.08} rx={tw * 0.27} ry={tw * 0.135} fill="#5BC8FF" />
          <Ellipse cx={cx} cy={y - tw * 0.1} rx={tw * 0.2} ry={tw * 0.1} fill="#8EDBFF" />
          <Rect
            x={cx - tw * 0.03}
            y={y - tw * (0.3 + level * 0.04)}
            width={tw * 0.06}
            height={tw * (0.2 + level * 0.04)}
            fill="#D5DEF0"
          />
          <Circle cx={cx} cy={y - tw * (0.3 + level * 0.04)} r={tw * 0.05} fill="#BFEFFF" />
          <Circle cx={cx - tw * 0.1} cy={y - tw * 0.2} r={tw * 0.022} fill="#BFEFFF" />
          <Circle cx={cx + tw * 0.1} cy={y - tw * 0.2} r={tw * 0.022} fill="#BFEFFF" />
        </G>
      );
      break;
    }
    case 'bridge': {
      art = (
        <G>
          <Ellipse cx={cx} cy={y} rx={tw * 0.46} ry={tw * 0.23} fill="#3A8FD8" opacity={0.9} />
          <Prism
            cx={cx}
            y={y - tw * 0.02}
            bw={tw * 0.74}
            bh={tw * 0.05}
            c={faces(max ? '#D8A25A' : '#B98544')}
          />
          <Line
            x1={cx - tw * 0.34}
            y1={y - tw * 0.12}
            x2={cx + tw * 0.04}
            y2={y + tw * 0.07}
            stroke="#8A5F2E"
            strokeWidth={tw * 0.03}
          />
          <Line
            x1={cx - tw * 0.04}
            y1={y - tw * 0.12}
            x2={cx + tw * 0.34}
            y2={y + tw * 0.07}
            stroke="#8A5F2E"
            strokeWidth={tw * 0.03}
          />
        </G>
      );
      break;
    }
    case 'castle': {
      const half = tw * 0.62;
      const bh = tw * (up ? 0.28 : 0.22);
      const tower = (dx: number, dy: number, i: number) => (
        <G key={i}>
          <Prism cx={cx + dx} y={y + dy} bw={tw * 0.2} bh={tw * 0.36} c={faces('#C7CEDF')} />
          <Pyramid
            cx={cx + dx}
            y={y + dy}
            bw={tw * 0.23}
            bh={tw * 0.36}
            rh={tw * 0.16}
            c={faces(Brand.secondary)}
          />
        </G>
      );
      art = (
        <G>
          {tower(-tw * 0.3, tw * 0.02, 0)}
          {tower(tw * 0.3, tw * 0.02, 1)}
          <Prism cx={cx} y={y + tw * 0.12} bw={half} bh={bh} c={faces('#D5DAE8')} />
          <Prism
            cx={cx}
            y={y - tw * 0.06}
            bw={tw * 0.34}
            bh={tw * (up ? 0.5 : 0.4)}
            c={faces('#E2E6F2')}
          />
          <FaceRect
            cx={cx}
            y={y - tw * 0.06}
            bw={tw * 0.34}
            bh={tw * (up ? 0.5 : 0.4)}
            face="l"
            u0={0.3}
            u1={0.7}
            v0={0.55}
            v1={0.9}
            fill={Brand.primaryDark}
          />
          <Pyramid
            cx={cx}
            y={y - tw * 0.06}
            bw={tw * 0.38}
            bh={tw * (up ? 0.5 : 0.4)}
            rh={tw * 0.2}
            c={faces(Brand.primary)}
          />
          {tower(0, -tw * 0.14, 2)}
          <Flag x={cx} y={y - tw * (up ? 0.76 : 0.66)} size={tw * 0.22} />
          {max ? <Circle cx={cx} cy={y - tw * 0.98} r={tw * 0.03} fill={Brand.accent} /> : null}
        </G>
      );
      break;
    }
    case 'town_hall': {
      const bh = tw * (up ? 0.3 : 0.24);
      const th = tw * (up ? 0.52 : 0.44);
      art = (
        <G>
          <Prism cx={cx} y={y + tw * 0.1} bw={tw * 0.7} bh={bh} c={faces('#E6D6B0')} />
          <Pyramid
            cx={cx}
            y={y + tw * 0.1}
            bw={tw * 0.74}
            bh={bh}
            rh={tw * 0.14}
            c={faces('#B5523B')}
          />
          <FaceRect
            cx={cx}
            y={y + tw * 0.1}
            bw={tw * 0.7}
            bh={bh}
            face="r"
            u0={0.4}
            u1={0.6}
            v0={0.4}
            v1={1}
            fill="#6B4A22"
          />
          <Prism cx={cx} y={y - tw * 0.04} bw={tw * 0.26} bh={th} c={faces('#F1E6C6')} />
          <FaceRect
            cx={cx}
            y={y - tw * 0.04}
            bw={tw * 0.26}
            bh={th}
            face="l"
            u0={0.25}
            u1={0.75}
            v0={0.15}
            v1={0.45}
            fill="#FFFFFF"
          />
          <Pyramid
            cx={cx}
            y={y - tw * 0.04}
            bw={tw * 0.3}
            bh={th}
            rh={tw * 0.16}
            c={faces('#B5523B')}
          />
          <Flag x={cx} y={y - tw * 0.04 - th - tw * 0.14} size={tw * 0.18} />
          {max ? (
            <Circle cx={cx} cy={y - tw * 0.04 - th - tw * 0.1} r={tw * 0.025} fill={Brand.accent} />
          ) : null}
        </G>
      );
      break;
    }
    case 'lamp_post': {
      art = (
        <G>
          <Prism cx={cx} y={y} bw={tw * 0.3} bh={tw * 0.04} c={faces('#8E98B0')} />
          <Rect
            x={cx - tw * 0.02}
            y={y - tw * (0.4 + level * 0.04)}
            width={tw * 0.04}
            height={tw * (0.38 + level * 0.04)}
            fill="#4B5470"
          />
          <Circle
            cx={cx}
            cy={y - tw * (0.42 + level * 0.04)}
            r={tw * 0.1}
            fill="rgba(255,214,102,0.35)"
          />
          <Circle cx={cx} cy={y - tw * (0.42 + level * 0.04)} r={tw * 0.055} fill="#FFD666" />
        </G>
      );
      break;
    }
    case 'statue': {
      const metal = max ? '#F2C14E' : up ? '#C9D2E6' : '#A5B0C8';
      art = (
        <G>
          <Prism cx={cx} y={y} bw={tw * 0.5} bh={tw * 0.12} c={faces('#9AA5BD')} />
          <Prism cx={cx} y={y - tw * 0.12} bw={tw * 0.3} bh={tw * 0.1} c={faces('#B7C1DC')} />
          <Rect
            x={cx - tw * 0.06}
            y={y - tw * 0.42}
            width={tw * 0.12}
            height={tw * 0.2}
            rx={tw * 0.04}
            fill={metal}
          />
          <Circle cx={cx} cy={y - tw * 0.47} r={tw * 0.06} fill={metal} />
          <Rect
            x={cx + tw * 0.06}
            y={y - tw * 0.62}
            width={tw * 0.025}
            height={tw * 0.4}
            fill={metal}
          />
          <Polygon
            points={P([
              [cx + tw * 0.085, y - tw * 0.62],
              [cx + tw * 0.2, y - tw * 0.57],
              [cx + tw * 0.085, y - tw * 0.52],
            ])}
            fill={Brand.accent}
          />
        </G>
      );
      break;
    }
    case 'wall':
    case 'gate': {
      const h = tw * (0.2 + level * 0.04);
      const stone = faces(level >= 3 ? '#D9DEEA' : level === 2 ? '#C3CAD9' : '#AEB6C8');
      // directions towards the middle of each side of the tile (screen offsets)
      const dirs: [number, number, number][] = [
        [1, tw / 4, -tw / 8], // north (row - 1)
        [2, tw / 4, tw / 8], // east (col + 1)
        [4, -tw / 4, tw / 8], // south (row + 1)
        [8, -tw / 4, -tw / 8], // west (col - 1)
      ];
      art = (
        <G>
          {dirs
            .filter(([bit, , dy]) => links & bit && dy < 0)
            .map(([bit, dx, dy]) => (
              <WallSegment key={bit} cx={cx} y={y} dx={dx} dy={dy} h={h} tw={tw} stone={stone} />
            ))}
          {type === 'gate' ? (
            <G>
              <Prism cx={cx - tw * 0.14} y={y + tw * 0.04} bw={tw * 0.2} bh={h * 1.5} c={stone} />
              <Prism cx={cx + tw * 0.14} y={y + tw * 0.04} bw={tw * 0.2} bh={h * 1.5} c={stone} />
              <Polygon
                points={P([
                  [cx - tw * 0.1, y - h * 0.1],
                  [cx + tw * 0.1, y - h * 0.1],
                  [cx + tw * 0.1, y - h * 1.1],
                  [cx - tw * 0.1, y - h * 1.1],
                ])}
                fill="#8A5F2E"
              />
              <Line
                x1={cx}
                y1={y - h * 0.1}
                x2={cx}
                y2={y - h * 1.1}
                stroke="#5B3F1C"
                strokeWidth={2}
              />
              {max ? <Circle cx={cx} cy={y - h * 1.7} r={tw * 0.04} fill={Brand.accent} /> : null}
            </G>
          ) : (
            <Prism cx={cx} y={y} bw={tw * 0.22} bh={h * 1.2} c={stone} />
          )}
          {dirs
            .filter(([bit, , dy]) => links & bit && dy > 0)
            .map(([bit, dx, dy]) => (
              <WallSegment key={bit} cx={cx} y={y} dx={dx} dy={dy} h={h} tw={tw} stone={stone} />
            ))}
        </G>
      );
      break;
    }
    case 'guard_tower': {
      const bh = tw * (0.5 + level * 0.1);
      art = (
        <G>
          <Prism cx={cx} y={y + tw * 0.05} bw={tw * 0.4} bh={bh} c={faces('#C7CEDF')} />
          <FaceRect
            cx={cx}
            y={y + tw * 0.05}
            bw={tw * 0.4}
            bh={bh}
            face="l"
            u0={0.3}
            u1={0.7}
            v0={0.2}
            v1={0.35}
            fill="#2B3350"
          />
          <Prism cx={cx} y={y + tw * 0.05 - bh} bw={tw * 0.5} bh={tw * 0.08} c={faces('#9AA5BD')} />
          <Pyramid
            cx={cx}
            y={y + tw * 0.05 - bh - tw * 0.08}
            bw={tw * 0.42}
            bh={0}
            rh={tw * 0.2}
            c={faces('#B5523B')}
          />
          <Flag x={cx} y={y + tw * 0.05 - bh - tw * 0.28} size={tw * 0.2} />
          {max ? (
            <Circle cx={cx} cy={y + tw * 0.05 - bh - tw * 0.52} r={tw * 0.03} fill={Brand.accent} />
          ) : null}
        </G>
      );
      break;
    }
    case 'royal_palace':
    default: {
      art = (
        <G>
          <Prism cx={cx} y={y + tw * 0.1} bw={tw * 0.84} bh={tw * 0.2} c={faces('#F3EEE2')} />
          <Prism
            cx={cx}
            y={y - tw * 0.02}
            bw={tw * 0.52}
            bh={tw * (0.28 + level * 0.03)}
            c={faces('#FFF8EA')}
          />
          <FaceRect
            cx={cx}
            y={y - tw * 0.02}
            bw={tw * 0.52}
            bh={tw * (0.28 + level * 0.03)}
            face="l"
            u0={0.25}
            u1={0.75}
            v0={0.45}
            v1={0.9}
            fill="#7A5BE0"
          />
          {[-0.36, 0.36].map((dx, i) => (
            <G key={i}>
              <Prism
                cx={cx + tw * dx}
                y={y + tw * 0.06}
                bw={tw * 0.18}
                bh={tw * 0.34}
                c={faces('#F3EEE2')}
              />
              <Pyramid
                cx={cx + tw * dx}
                y={y + tw * 0.06}
                bw={tw * 0.2}
                bh={tw * 0.34}
                rh={tw * 0.14}
                c={faces(Brand.accent)}
              />
            </G>
          ))}
          <Ellipse
            cx={cx}
            cy={y - tw * (0.34 + level * 0.03)}
            rx={tw * 0.2}
            ry={tw * 0.16}
            fill={Brand.accent}
          />
          <Ellipse
            cx={cx - tw * 0.06}
            cy={y - tw * (0.4 + level * 0.03)}
            rx={tw * 0.06}
            ry={tw * 0.04}
            fill="rgba(255,255,255,0.55)"
          />
          <Flag x={cx} y={y - tw * (0.48 + level * 0.03)} size={tw * 0.2} />
        </G>
      );
    }
  }

  if (flip) {
    return <G transform={`translate(${cx * 2},0) scale(-1,1)`}>{art}</G>;
  }
  return art;
}

export const BuildingArt = memo(BuildingArtBase);
