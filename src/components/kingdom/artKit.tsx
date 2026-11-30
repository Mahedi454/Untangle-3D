import type { ReactElement } from 'react';
import { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { Brand, shade } from '../../constants/colors';

export type Pt = [number, number];
export const P = (pts: Pt[]) => pts.map((p) => `${p[0]},${p[1]}`).join(' ');

/** UNTANGLE 3D art palette: every building draws from these colours. */
export const ART = {
  grass: '#70C94B',
  forest: '#245B35',
  royalBlue: '#2878E5',
  skyBlue: '#36B8FF',
  gold: '#FFC857',
  royalPurple: '#6C4BFF',
  stone: '#929BA9',
  wood: '#98613B',
  warmWhite: '#F5F1E8',
  crystal: '#83E9FF',
} as const;

export type { ReactElement };
export { Circle, Ellipse, G, Line, Path, Polygon, Rect };

export interface Faces {
  top: string;
  left: string;
  right: string;
}

/** Colour set for a base colour: lit top, mid left, dark right. */
export function faces(base: string): Faces {
  return { top: shade(base, 0.22), left: base, right: shade(base, -0.22) };
}

/** An isometric box standing on the ground at (cx, y) with a diamond footprint `bw` wide. */
export function Prism({
  cx,
  y,
  bw,
  bh,
  c,
}: {
  cx: number;
  y: number;
  bw: number;
  bh: number;
  c: Faces;
}) {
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
export function Pyramid({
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
export function FaceRect({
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

export function Flag({ x, y, size }: { x: number; y: number; size: number }) {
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

/** A point on a prism face (u 0..1 across, v 0..1 down), matching FaceRect's geometry. */
export function onFace(
  cx: number,
  y: number,
  bw: number,
  bh: number,
  face: 'l' | 'r',
  u: number,
  v: number,
): Pt {
  const hh = bw / 4;
  const ty = y - bh;
  return face === 'l'
    ? [cx - bw / 2 + u * (bw / 2), ty + u * hh + v * bh]
    : [cx + bw / 2 - u * (bw / 2), ty + u * hh + v * bh];
}
