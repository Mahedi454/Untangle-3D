import type { ReactElement } from 'react';
import {
  ART,
  Circle,
  Ellipse,
  FaceRect,
  G,
  Line,
  Polygon,
  Prism,
  Pyramid,
  Rect,
  faces,
  P,
  type Pt,
} from '../artKit';
import { Bush, Flowers, Glow, Tree } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 2x2 footprint. */
  tw: number;
}

const STRIPES: [string, string][] = [
  ['#E8563F', '#FFFFFF'],
  ['#2878E5', '#FFFFFF'],
  ['#FFC857', '#FFFFFF'],
  ['#3FB27F', '#FFFFFF'],
];

/** A striped cloth awning: a tilted band from a to b, hanging `drop` pixels towards the viewer. */
function Awning({
  a,
  b,
  drop,
  colors,
  stripes = 5,
}: {
  a: Pt;
  b: Pt;
  drop: number;
  colors: [string, string];
  stripes?: number;
}) {
  const els: ReactElement[] = [];
  for (let i = 0; i < stripes; i++) {
    const t0 = i / stripes;
    const t1 = (i + 1) / stripes;
    const p0: Pt = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
    const p1: Pt = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
    els.push(
      <Polygon
        key={i}
        points={P([p0, p1, [p1[0], p1[1] + drop], [p0[0], p0[1] + drop]])}
        fill={colors[i % 2]}
      />,
    );
  }
  return <G>{els}</G>;
}

/** Goods on a counter: coloured fruit and loaves. */
function Goods({ x, y, s }: { x: number; y: number; s: number }) {
  const cols = ['#E8563F', '#FFC857', '#7BC74D', '#B58CFF', '#FF8A4C'];
  return (
    <G>
      {cols.map((c, i) => (
        <Circle
          key={i}
          cx={x + (i - 2) * s * 0.5}
          cy={y - (i % 2) * s * 0.18}
          r={s * 0.22}
          fill={c}
        />
      ))}
    </G>
  );
}

function Crate({ x, y, s }: { x: number; y: number; s: number }) {
  return <Prism cx={x} y={y} bw={s} bh={s * 0.6} c={faces('#B07A3F')} />;
}

function Barrel({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={s * 0.5} ry={s * 0.22} fill="#7A4A2A" />
      <Rect x={x - s * 0.5} y={y - s * 0.9} width={s} height={s * 0.9} fill="#98613B" />
      <Ellipse cx={x} cy={y - s * 0.9} rx={s * 0.5} ry={s * 0.22} fill="#B07A3F" />
      <Line
        x1={x - s * 0.5}
        y1={y - s * 0.5}
        x2={x + s * 0.5}
        y2={y - s * 0.5}
        stroke="#5B3A1E"
        strokeWidth={1.2}
      />
    </G>
  );
}

function Pot({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <G>
      <Polygon
        points={P([
          [x - s * 0.5, y - s * 0.6],
          [x + s * 0.5, y - s * 0.6],
          [x + s * 0.35, y],
          [x - s * 0.35, y],
        ])}
        fill="#C0603F"
      />
      <Circle cx={x - s * 0.2} cy={y - s * 0.85} r={s * 0.3} fill="#FF6B9A" />
      <Circle cx={x + s * 0.2} cy={y - s * 0.8} r={s * 0.28} fill="#FFC857" />
      <Circle cx={x} cy={y - s * 1.0} r={s * 0.26} fill="#7BC74D" />
    </G>
  );
}

function Lantern({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <G>
      <Line x1={x} y1={y} x2={x} y2={y - s * 1.2} stroke="#4B5470" strokeWidth={1.4} />
      <Circle cx={x} cy={y - s * 1.3} r={s * 0.28} fill={color} />
    </G>
  );
}

/** A coloured flag line (bunting) strung between two points. */
function Bunting({ a, b, s }: { a: Pt; b: Pt; s: number }) {
  const cols = ['#E8563F', '#FFC857', '#2878E5', '#3FB27F', '#FF6B9A'];
  const els: ReactElement[] = [
    <Line key="l" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#4B5470" strokeWidth={1} />,
  ];
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    els.push(
      <Polygon
        key={i}
        points={P([
          [x - s * 0.5, y],
          [x + s * 0.5, y],
          [x, y + s * 0.9],
        ])}
        fill={cols[i % cols.length]}
      />,
    );
  }
  return <G>{els}</G>;
}

/** Market: 10 levels, from a wooden stall to a grand royal marketplace. */
export function MarketArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.12;
  const royal = L >= 9;
  const roofCol = royal ? ART.royalBlue : L >= 5 ? '#B5523B' : '#7A4A2A';
  const wall = royal ? ART.warmWhite : L >= 7 ? '#EADFC8' : L >= 5 ? '#D9CDB0' : ART.wood;

  const shop = (
    x: number,
    yy: number,
    bw: number,
    bh: number,
    rh: number,
    stripe: number,
    key: string,
  ) => (
    <G key={key}>
      <Prism cx={x} y={yy} bw={bw} bh={bh} c={faces(wall)} />
      <FaceRect
        cx={x}
        y={yy}
        bw={bw}
        bh={bh}
        face="r"
        u0={0.18}
        u1={0.82}
        v0={0.42}
        v1={1}
        fill="#3A2A1E"
      />
      <Pyramid cx={x} y={yy} bw={bw * 1.1} bh={bh} rh={rh} c={faces(roofCol)} />
      {royal ? (
        <G>
          <Line
            x1={x - bw * 0.55}
            y1={yy - bh}
            x2={x}
            y2={yy - bh + bw * 0.275}
            stroke={ART.gold}
            strokeWidth={1.8}
          />
          <Line
            x1={x + bw * 0.55}
            y1={yy - bh}
            x2={x}
            y2={yy - bh + bw * 0.275}
            stroke={ART.gold}
            strokeWidth={1.8}
          />
        </G>
      ) : null}
      <Awning
        a={[x - bw * 0.46, yy - bh * 0.62 + bw * 0.22]}
        b={[x + bw * 0.02, yy - bh * 0.62 + bw * 0.01 + bw * 0.22 * 0]}
        drop={bh * 0.2}
        colors={STRIPES[stripe % STRIPES.length]}
        stripes={4}
      />
    </G>
  );

  return (
    <G>
      {L >= 9 ? (
        <Glow
          x={cx}
          y={y - tw * 0.1}
          rx={tw * 0.55}
          ry={tw * 0.3}
          color={ART.gold}
          strength={L === 10 ? 0.22 : 0.12}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.1}
        rx={tw * 0.56}
        ry={tw * 0.22}
        fill="#000"
        fillOpacity={0.2}
      />

      {/* central market square (level 8+) */}
      {L >= 8 ? (
        <G>
          <Polygon
            points={P([
              [cx, y - tw * 0.2],
              [cx + tw * 0.42, y],
              [cx, y + tw * 0.2],
              [cx - tw * 0.42, y],
            ])}
            fill={royal ? '#F3E7C4' : '#CFC6AE'}
          />
          <Polygon
            points={P([
              [cx, y - tw * 0.15],
              [cx + tw * 0.31, y],
              [cx, y + tw * 0.15],
              [cx - tw * 0.31, y],
            ])}
            fill={royal ? '#E4D5A2' : '#BDB295'}
          />
        </G>
      ) : null}

      {/* levels 1-2: a wooden stall; levels 3-4: bigger stall with awning */}
      {L <= 4 ? (
        <G>
          {/* posts and counter */}
          <Prism
            cx={cx}
            y={y}
            bw={tw * (L <= 1 ? 0.3 : L <= 2 ? 0.34 : L <= 3 ? 0.4 : 0.46)}
            bh={tw * 0.08}
            c={faces(ART.wood)}
          />
          {[
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].map(([sx, sy], i) => {
            const w = tw * (L <= 2 ? 0.14 : 0.2);
            const px = cx + (sx - sy) * w * 0.5;
            const py = y + (sx + sy) * w * 0.25 - tw * 0.04;
            return (
              <Line
                key={i}
                x1={px}
                y1={py + tw * 0.04}
                x2={px}
                y2={py - tw * (L <= 2 ? 0.2 : 0.24)}
                stroke="#6B4A22"
                strokeWidth={tw * 0.02}
              />
            );
          })}
          {L <= 2 ? (
            <Pyramid
              cx={cx}
              y={y - tw * 0.2}
              bw={tw * 0.4}
              bh={0}
              rh={tw * 0.1}
              c={faces(L === 1 ? '#C9A25A' : '#7A4A2A')}
            />
          ) : (
            <G>
              <Pyramid
                cx={cx}
                y={y - tw * 0.24}
                bw={tw * 0.5}
                bh={0}
                rh={tw * 0.06}
                c={faces('#FFFFFF')}
              />
              <Awning
                a={[cx - tw * 0.25, y - tw * 0.24]}
                b={[cx, y - tw * 0.24 + tw * 0.125]}
                drop={tw * 0.07}
                colors={STRIPES[0]}
                stripes={5}
              />
              <Awning
                a={[cx, y - tw * 0.24 + tw * 0.125]}
                b={[cx + tw * 0.25, y - tw * 0.24]}
                drop={tw * 0.07}
                colors={STRIPES[1]}
                stripes={5}
              />
            </G>
          )}
          <Goods x={cx} y={y - tw * 0.085} s={tw * 0.045} />
          {L >= 2 ? <Crate x={cx + tw * 0.3} y={y + tw * 0.1} s={tw * 0.09} /> : null}
          {L >= 3 ? <Barrel x={cx - tw * 0.3} y={y + tw * 0.1} s={tw * 0.075} /> : null}
          {L >= 3 ? (
            <G>
              <Line
                x1={cx + tw * 0.2}
                y1={y - tw * 0.2}
                x2={cx + tw * 0.2}
                y2={y - tw * 0.1}
                stroke="#4B5470"
                strokeWidth={1}
              />
              <Rect
                x={cx + tw * 0.16}
                y={y - tw * 0.1}
                width={tw * 0.08}
                height={tw * 0.05}
                fill="#FFC857"
                stroke="#B8860B"
                strokeWidth={0.8}
              />
            </G>
          ) : null}
          {L >= 4 ? (
            <G>
              <Prism
                cx={cx - tw * 0.32}
                y={y + tw * 0.02}
                bw={tw * 0.26}
                bh={tw * 0.07}
                c={faces(ART.wood)}
              />
              <Goods x={cx - tw * 0.32} y={y - tw * 0.05} s={tw * 0.035} />
              <Awning
                a={[cx - tw * 0.45, y - tw * 0.14]}
                b={[cx - tw * 0.19, y - tw * 0.01]}
                drop={tw * 0.05}
                colors={STRIPES[2]}
                stripes={4}
              />
            </G>
          ) : null}
        </G>
      ) : null}

      {/* levels 5-6: permanent market building with stalls */}
      {L >= 5 && L <= 6 ? (
        <G>
          <Prism cx={cx} y={y} bw={tw * 0.6} bh={tw * 0.04} c={faces('#8E98A8')} />
          {shop(cx, y - tw * 0.04, tw * 0.46, tw * 0.22, tw * 0.15, 0, 'm5')}
          <Prism
            cx={cx - tw * 0.34}
            y={y + tw * 0.03}
            bw={tw * 0.24}
            bh={tw * 0.06}
            c={faces(ART.wood)}
          />
          <Goods x={cx - tw * 0.34} y={y - tw * 0.03} s={tw * 0.03} />
          <Awning
            a={[cx - tw * 0.46, y - tw * 0.12]}
            b={[cx - tw * 0.22, y]}
            drop={tw * 0.05}
            colors={STRIPES[1]}
            stripes={4}
          />
          <Prism
            cx={cx + tw * 0.34}
            y={y + tw * 0.03}
            bw={tw * 0.24}
            bh={tw * 0.06}
            c={faces(ART.wood)}
          />
          <Goods x={cx + tw * 0.34} y={y - tw * 0.03} s={tw * 0.03} />
          <Awning
            a={[cx + tw * 0.22, y]}
            b={[cx + tw * 0.46, y - tw * 0.12]}
            drop={tw * 0.05}
            colors={STRIPES[2]}
            stripes={4}
          />
          {L === 6 ? (
            <Bunting
              a={[cx - tw * 0.4, y - tw * 0.2]}
              b={[cx + tw * 0.4, y - tw * 0.2]}
              s={tw * 0.035}
            />
          ) : null}
          {L === 6 ? (
            <Lantern x={cx - tw * 0.12} y={y + tw * 0.12} s={tw * 0.05} color="#FFE08F" />
          ) : null}
        </G>
      ) : null}

      {/* levels 7-10: connected shops around the plaza */}
      {L >= 7 ? (
        <G>
          <Prism cx={cx} y={y + tw * 0.01} bw={tw * 0.9} bh={tw * 0.02} c={faces('#8E98A8')} />
          {shop(cx - tw * 0.3, y - tw * 0.08, tw * 0.3, tw * 0.22, tw * 0.15, 1, 'sl')}
          {shop(cx + tw * 0.3, y - tw * 0.08, tw * 0.3, tw * 0.22, tw * 0.15, 2, 'sr')}
          {shop(cx, y - tw * 0.2, tw * 0.34, tw * (royal ? 0.3 : 0.26), tw * 0.18, 0, 'sc')}
          {L >= 8 ? (
            <Bunting
              a={[cx - tw * 0.4, y - tw * 0.26]}
              b={[cx + tw * 0.4, y - tw * 0.26]}
              s={tw * 0.035}
            />
          ) : null}
          <Pot x={cx - tw * 0.1} y={y + tw * 0.22} s={tw * 0.05} />
          <Pot x={cx + tw * 0.14} y={y + tw * 0.24} s={tw * 0.05} />
          <Lantern
            x={cx - tw * 0.42}
            y={y + tw * 0.08}
            s={tw * 0.05}
            color={royal ? ART.gold : '#FFE08F'}
          />
          <Lantern
            x={cx + tw * 0.44}
            y={y + tw * 0.1}
            s={tw * 0.05}
            color={royal ? ART.gold : '#FFE08F'}
          />
        </G>
      ) : null}

      {/* two extra front stalls and banner poles (level 8+) */}
      {L >= 8 ? (
        <G>
          <Prism
            cx={cx - tw * 0.36}
            y={y + tw * 0.2}
            bw={tw * 0.24}
            bh={tw * 0.06}
            c={faces(ART.wood)}
          />
          <Goods x={cx - tw * 0.36} y={y + tw * 0.14} s={tw * 0.03} />
          <Awning
            a={[cx - tw * 0.48, y + tw * 0.11]}
            b={[cx - tw * 0.24, y + tw * 0.23]}
            drop={tw * 0.05}
            colors={STRIPES[3]}
            stripes={4}
          />
          <Prism
            cx={cx + tw * 0.38}
            y={y + tw * 0.22}
            bw={tw * 0.24}
            bh={tw * 0.06}
            c={faces(ART.wood)}
          />
          <Goods x={cx + tw * 0.38} y={y + tw * 0.16} s={tw * 0.03} />
          <Awning
            a={[cx + tw * 0.26, y + tw * 0.25]}
            b={[cx + tw * 0.5, y + tw * 0.13]}
            drop={tw * 0.05}
            colors={STRIPES[0]}
            stripes={4}
          />
          <Line
            x1={cx - tw * 0.1}
            y1={y + tw * 0.36}
            x2={cx - tw * 0.1}
            y2={y + tw * 0.2}
            stroke="#4B5470"
            strokeWidth={1.5}
          />
          <Polygon
            points={P([
              [cx - tw * 0.1, y + tw * 0.2],
              [cx - tw * 0.1 + tw * 0.07, y + tw * 0.23],
              [cx - tw * 0.1, y + tw * 0.26],
            ])}
            fill="#E8563F"
          />
        </G>
      ) : null}

      {/* royal central centrepiece (level 9+) */}
      {L >= 9 ? (
        <G>
          <Ellipse cx={cx} cy={y + tw * 0.12} rx={tw * 0.1} ry={tw * 0.05} fill="#D9D3C5" />
          <Ellipse cx={cx} cy={y + tw * 0.115} rx={tw * 0.07} ry={tw * 0.035} fill={ART.skyBlue} />
          <Line
            x1={cx}
            y1={y + tw * 0.11}
            x2={cx}
            y2={y + tw * 0.03}
            stroke="#BFEAFF"
            strokeWidth={2.2}
          />
          <Circle
            cx={cx}
            cy={y + tw * 0.03}
            r={tw * 0.02}
            fill={L === 10 ? ART.crystal : '#E4F6FF'}
          />
        </G>
      ) : null}
      {L === 10 ? (
        <G>
          <Tree x={cx - tw * 0.46} y={y + tw * 0.18} s={tw * 0.34} />
          <Tree x={cx + tw * 0.48} y={y + tw * 0.2} s={tw * 0.34} />
          <Flowers x={cx - tw * 0.25} y={y + tw * 0.3} s={tw * 0.1} />
          <Flowers x={cx + tw * 0.28} y={y + tw * 0.32} s={tw * 0.1} />
        </G>
      ) : null}
      {L >= 7 && L <= 9 ? <Bush x={cx - tw * 0.46} y={y + tw * 0.2} r={tw * 0.05} /> : null}
    </G>
  );
}
