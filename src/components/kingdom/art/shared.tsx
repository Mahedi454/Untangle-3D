import { ART, Circle, Ellipse, G, Line, Polygon, Prism, Pyramid, faces, P } from '../artKit';
import { shade } from '../../../constants/colors';

/** Soft light halo used for glowing buildings (plain translucent ellipses, safe on Android). */
export function Glow({
  x,
  y,
  rx,
  ry,
  color,
  strength = 0.22,
}: {
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
  strength?: number;
}) {
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill={color} fillOpacity={strength * 0.55} />
      <Ellipse
        cx={x}
        cy={y}
        rx={rx * 0.7}
        ry={ry * 0.7}
        fill={color}
        fillOpacity={strength * 0.7}
      />
    </G>
  );
}

/** A faceted crystal standing on the ground at (x, y). */
export function Crystal({
  x,
  y,
  h,
  w,
  color,
  tilt = 0,
}: {
  x: number;
  y: number;
  h: number;
  w: number;
  color: string;
  /** Horizontal lean of the tip. */
  tilt?: number;
}) {
  const tip: [number, number] = [x + tilt, y - h];
  const bl: [number, number] = [x - w / 2, y];
  const br: [number, number] = [x + w / 2, y];
  const ml: [number, number] = [x - w * 0.46 + tilt * 0.4, y - h * 0.62];
  const mr: [number, number] = [x + w * 0.46 + tilt * 0.4, y - h * 0.62];
  return (
    <G>
      <Polygon
        points={P([bl, br, mr, tip, ml])}
        fill={color}
        stroke={shade(color, -0.3)}
        strokeWidth={0.8}
      />
      <Polygon points={P([[x + tilt * 0.4, y], br, mr, tip])} fill={shade(color, -0.22)} />
      <Polygon points={P([bl, [x + tilt * 0.4, y], tip, ml])} fill={shade(color, 0.28)} />
      <Line
        x1={tip[0]}
        y1={tip[1]}
        x2={ml[0] + w * 0.18}
        y2={ml[1] + h * 0.12}
        stroke="#FFFFFF"
        strokeOpacity={0.7}
        strokeWidth={1}
      />
    </G>
  );
}

/** Gold coin seen from the front. */
export function Coin({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={ART.gold} stroke="#B8860B" strokeWidth={r * 0.25} />
      <Circle cx={x} cy={y} r={r * 0.55} fill="none" stroke="#B8860B" strokeWidth={r * 0.18} />
      <Ellipse
        cx={x - r * 0.3}
        cy={y - r * 0.35}
        rx={r * 0.3}
        ry={r * 0.18}
        fill="#FFFFFF"
        fillOpacity={0.6}
      />
    </G>
  );
}

/** A rocky hill: a stone block topped by a pyramid, the base of every mine. */
export function Hill({
  cx,
  y,
  bw,
  bh,
  rh,
  base,
}: {
  cx: number;
  y: number;
  bw: number;
  bh: number;
  rh: number;
  base: string;
}) {
  return (
    <G>
      <Prism cx={cx} y={y} bw={bw} bh={bh} c={faces(base)} />
      <Pyramid cx={cx} y={y} bw={bw * 0.98} bh={bh} rh={rh} c={faces(shade(base, 0.06))} />
    </G>
  );
}

/** A small mine cart with a heap of nuggets. */
export function Cart({ x, y, s, load }: { x: number; y: number; s: number; load: string }) {
  return (
    <G>
      <Polygon
        points={P([
          [x - s * 0.5, y - s * 0.45],
          [x + s * 0.5, y - s * 0.45],
          [x + s * 0.38, y],
          [x - s * 0.38, y],
        ])}
        fill={ART.wood}
        stroke="#5B3A1E"
        strokeWidth={1}
      />
      <Ellipse cx={x} cy={y - s * 0.46} rx={s * 0.46} ry={s * 0.15} fill={load} />
      <Circle cx={x - s * 0.26} cy={y + s * 0.04} r={s * 0.12} fill="#3B3F4C" />
      <Circle cx={x + s * 0.26} cy={y + s * 0.04} r={s * 0.12} fill="#3B3F4C" />
    </G>
  );
}

/** A round bush made of three overlapping leaf balls. */
export function Bush({
  x,
  y,
  r,
  color = '#3E9B3A',
}: {
  x: number;
  y: number;
  r: number;
  color?: string;
}) {
  return (
    <G>
      <Ellipse
        cx={x + r * 0.1}
        cy={y + r * 0.15}
        rx={r * 1.1}
        ry={r * 0.4}
        fill="#000"
        fillOpacity={0.18}
      />
      <Circle cx={x - r * 0.5} cy={y - r * 0.3} r={r * 0.7} fill={shade(color, -0.12)} />
      <Circle cx={x + r * 0.5} cy={y - r * 0.3} r={r * 0.7} fill={shade(color, -0.12)} />
      <Circle cx={x} cy={y - r * 0.6} r={r * 0.85} fill={color} />
      <Circle cx={x - r * 0.25} cy={y - r * 0.85} r={r * 0.3} fill={shade(color, 0.25)} />
    </G>
  );
}

/** A small round tree with a trunk. */
export function Tree({
  x,
  y,
  s,
  color = '#3E9B3A',
}: {
  x: number;
  y: number;
  s: number;
  color?: string;
}) {
  return (
    <G>
      <Ellipse
        cx={x + s * 0.05}
        cy={y + s * 0.04}
        rx={s * 0.3}
        ry={s * 0.1}
        fill="#000"
        fillOpacity={0.2}
      />
      <Line x1={x} y1={y} x2={x} y2={y - s * 0.4} stroke={ART.wood} strokeWidth={s * 0.1} />
      <Circle cx={x} cy={y - s * 0.62} r={s * 0.3} fill={shade(color, -0.1)} />
      <Circle cx={x - s * 0.12} cy={y - s * 0.74} r={s * 0.2} fill={color} />
      <Circle cx={x + s * 0.14} cy={y - s * 0.7} r={s * 0.18} fill={shade(color, 0.12)} />
    </G>
  );
}

/** A little bed of flowers. */
export function Flowers({ x, y, s }: { x: number; y: number; s: number }) {
  const cols = ['#FF6B9A', '#FFC857', '#FFFFFF', '#B58CFF'];
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={s * 0.6} ry={s * 0.22} fill="#4FA33C" />
      {cols.map((c, i) => (
        <Circle
          key={i}
          cx={x + (i - 1.5) * s * 0.28}
          cy={y - s * 0.1 + (i % 2) * s * 0.06}
          r={s * 0.1}
          fill={c}
        />
      ))}
    </G>
  );
}

/** Low fence along the two front edges of a footprint diamond centred at (cx, y) with width bw. */
export function Fence({
  cx,
  y,
  bw,
  color = '#F5F1E8',
}: {
  cx: number;
  y: number;
  bw: number;
  color?: string;
}) {
  const L: [number, number] = [cx - bw / 2, y];
  const B: [number, number] = [cx, y + bw / 4];
  const R: [number, number] = [cx + bw / 2, y];
  const lift = bw * 0.09;
  const post = (p: [number, number], i: number) => (
    <Line
      key={i}
      x1={p[0]}
      y1={p[1]}
      x2={p[0]}
      y2={p[1] - lift}
      stroke={color}
      strokeWidth={bw * 0.025}
    />
  );
  const mid = (a: [number, number], b: [number, number], t: number): [number, number] => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ];
  return (
    <G>
      <Line
        x1={L[0]}
        y1={L[1] - lift * 0.8}
        x2={B[0]}
        y2={B[1] - lift * 0.8}
        stroke={color}
        strokeWidth={bw * 0.02}
      />
      <Line
        x1={B[0]}
        y1={B[1] - lift * 0.8}
        x2={R[0]}
        y2={R[1] - lift * 0.8}
        stroke={color}
        strokeWidth={bw * 0.02}
      />
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => post(mid(L, B, t), i))}
      {[0.25, 0.5, 0.75, 1].map((t, i) => post(mid(B, R, t), i + 10))}
    </G>
  );
}
