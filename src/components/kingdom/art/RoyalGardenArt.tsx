import type { ReactElement } from 'react';
import { ART, Circle, Ellipse, G, Line, Polygon, Prism, Rect, faces, P, type Pt } from '../artKit';
import { Bush, Crystal, Glow, Tree } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 2x2 footprint. */
  tw: number;
}

const BED_COLORS = ['#FF6B9A', '#FFC857', '#B58CFF', '#FFFFFF', '#FF8A4C', '#36B8FF'];
const HEDGE = '#2F7D3A';
const PATH = '#E8DFC8';

interface Item {
  depth: number;
  el: ReactElement;
}

/** Royal Garden: 10 levels, from a small green garden to a grand royal botanical garden. */
export function RoyalGardenArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const hw = tw * 0.94;
  const gy = cy + tw * 0.12;
  /** Garden coordinates: a runs towards the lower right, b towards the lower left, both -1..1. */
  const iso = (a: number, b: number): Pt => [cx + ((a - b) * hw) / 4, gy + ((a + b) * hw) / 8];
  const quad = (
    a0: number,
    b0: number,
    a1: number,
    b1: number,
    fill: string,
    key: string,
    op = 1,
  ) => (
    <Polygon
      key={key}
      points={P([iso(a0, b0), iso(a1, b0), iso(a1, b1), iso(a0, b1)])}
      fill={fill}
      fillOpacity={op}
    />
  );
  const items: Item[] = [];
  const add = (a: number, b: number, el: ReactElement) => items.push({ depth: a + b, el });

  const bed = (a: number, b: number, s: number, k: number, key: string) => {
    const dots: ReactElement[] = [];
    for (let i = 0; i < 6; i++) {
      const da = ((i % 3) - 1) * s * 0.55;
      const db = (Math.floor(i / 3) - 0.5) * s * 0.9;
      const p = iso(a + da, b + db);
      dots.push(
        <Circle
          key={i}
          cx={p[0]}
          cy={p[1] - tw * 0.012}
          r={tw * 0.017}
          fill={BED_COLORS[(k + i) % BED_COLORS.length]}
        />,
      );
    }
    add(
      a,
      b,
      <G key={key}>
        {quad(a - s, b - s, a + s, b + s, '#5BB84A', key + 'q')}
        {quad(a - s * 0.9, b - s * 0.9, a + s * 0.9, b + s * 0.9, '#3FA23A', key + 'r', 0.9)}
        {dots}
      </G>,
    );
  };

  const hedge = (a: number, b: number, key: string, h = 0.05) => {
    const p = iso(a, b);
    add(a, b, <Prism key={key} cx={p[0]} y={p[1]} bw={tw * 0.11} bh={tw * h} c={faces(HEDGE)} />);
  };

  const lamp = (a: number, b: number, key: string, color: string) => {
    const p = iso(a, b);
    add(
      a,
      b,
      <G key={key}>
        <Line
          x1={p[0]}
          y1={p[1]}
          x2={p[0]}
          y2={p[1] - tw * 0.16}
          stroke="#4B5470"
          strokeWidth={1.5}
        />
        <Circle cx={p[0]} cy={p[1] - tw * 0.17} r={tw * 0.024} fill={color} />
      </G>,
    );
  };

  const statue = (a: number, b: number, key: string) => {
    const p = iso(a, b);
    add(
      a,
      b,
      <G key={key}>
        <Prism cx={p[0]} y={p[1]} bw={tw * 0.1} bh={tw * 0.07} c={faces('#B9C1D1')} />
        <Rect
          x={p[0] - tw * 0.02}
          y={p[1] - tw * 0.18}
          width={tw * 0.04}
          height={tw * 0.11}
          rx={tw * 0.015}
          fill={L >= 9 ? ART.gold : '#D6DCE8'}
        />
        <Circle
          cx={p[0]}
          cy={p[1] - tw * 0.2}
          r={tw * 0.025}
          fill={L >= 9 ? ART.gold : '#D6DCE8'}
        />
      </G>,
    );
  };

  const topiary = (a: number, b: number, key: string) => {
    const p = iso(a, b);
    add(
      a,
      b,
      <G key={key}>
        <Ellipse
          cx={p[0]}
          cy={p[1] + tw * 0.01}
          rx={tw * 0.05}
          ry={tw * 0.02}
          fill="#000"
          fillOpacity={0.2}
        />
        <Line
          x1={p[0]}
          y1={p[1]}
          x2={p[0]}
          y2={p[1] - tw * 0.07}
          stroke={ART.wood}
          strokeWidth={2}
        />
        <Circle cx={p[0]} cy={p[1] - tw * 0.12} r={tw * 0.055} fill="#2F8F3F" />
        <Circle cx={p[0] - tw * 0.018} cy={p[1] - tw * 0.135} r={tw * 0.02} fill="#5BC15A" />
      </G>,
    );
  };

  const tree = (a: number, b: number, key: string, s = 0.36) => {
    const p = iso(a, b);
    add(a, b, <Tree key={key} x={p[0]} y={p[1]} s={tw * s} />);
  };
  const bush = (a: number, b: number, key: string, r = 0.055) => {
    const p = iso(a, b);
    add(a, b, <Bush key={key} x={p[0]} y={p[1]} r={tw * r} color={L >= 7 ? HEDGE : '#3E9B3A'} />);
  };

  // ---------- level content
  // simple pathway through the middle (levels 1-2), stone cross paths later
  const pathEls: ReactElement[] = [];
  if (L <= 2) {
    pathEls.push(quad(-0.12, -1, 0.12, 1, PATH, 'p1'));
  } else if (L < 9) {
    pathEls.push(quad(-0.12, -1, 0.12, 1, PATH, 'p1'));
    pathEls.push(quad(-1, -0.12, 1, 0.12, PATH, 'p2'));
  } else {
    pathEls.push(quad(-0.12, -1, 0.12, 1, '#F3E7C4', 'p1'));
    pathEls.push(quad(-1, -0.12, 1, 0.12, '#F3E7C4', 'p2'));
    // ring path
    const ring: Pt[] = [];
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      ring.push(iso(Math.cos(t) * 0.5, Math.sin(t) * 0.5));
    }
    pathEls.push(
      <Polygon key="ring" points={P(ring)} fill="none" stroke="#F3E7C4" strokeWidth={tw * 0.05} />,
    );
  }

  if (L <= 2) {
    bush(-0.7, -0.7, 'b1');
    bush(0.7, -0.6, 'b2');
    if (L >= 2) bush(-0.6, 0.7, 'b3');
    [
      [-0.55, -0.2],
      [0.5, 0.45],
      [0.35, -0.55],
      [-0.4, 0.4],
    ].forEach(([a, b], i) => {
      const p = iso(a, b);
      add(
        a,
        b,
        <G key={'f' + i}>
          <Circle cx={p[0]} cy={p[1]} r={tw * 0.018} fill={BED_COLORS[i]} />
          <Circle
            cx={p[0] + tw * 0.03}
            cy={p[1] + tw * 0.01}
            r={tw * 0.014}
            fill={BED_COLORS[i + 1]}
          />
        </G>,
      );
      if (L < 2 && i >= 2) return;
    });
  } else {
    // organised flower beds in the four quadrants
    bed(-0.55, -0.55, 0.28, 0, 'bd1');
    bed(0.55, -0.55, 0.28, 2, 'bd2');
    bed(-0.55, 0.55, 0.28, 4, 'bd3');
    bed(0.55, 0.55, 0.28, 1, 'bd4');
  }
  if (L >= 2) {
    const p = iso(0.02, -0.72);
    add(
      0.02,
      -0.72,
      <G key="bench">
        <Prism cx={p[0]} y={p[1]} bw={tw * 0.12} bh={tw * 0.03} c={faces(ART.wood)} />
        <Prism cx={p[0]} y={p[1] - tw * 0.03} bw={tw * 0.12} bh={tw * 0.02} c={faces('#B07A3F')} />
      </G>,
    );
  }
  if (L >= 3) {
    hedge(-0.95, -0.95, 'h0');
    hedge(0.95, 0.95, 'h1');
  }
  if (L >= 4) {
    for (let i = -0.8; i <= 0.8; i += 0.4) {
      hedge(i, -0.97, 'hr' + i);
      hedge(-0.97, i, 'hl' + i);
      hedge(i, 0.97, 'hf' + i);
      hedge(0.97, i, 'hg' + i);
    }
    tree(-0.9, -0.9, 't1');
    tree(0.9, -0.9, 't2');
  }
  // central flower arrangement (level 5+)
  if (L >= 5) {
    const c = iso(0, 0);
    add(
      0,
      0,
      <G key="center">
        <Ellipse cx={c[0]} cy={c[1] + tw * 0.01} rx={tw * 0.13} ry={tw * 0.065} fill="#C9C1A8" />
        <Ellipse cx={c[0]} cy={c[1]} rx={tw * 0.11} ry={tw * 0.055} fill="#4FAF45" />
        {[0, 1, 2, 3, 4].map((i) => (
          <Circle
            key={i}
            cx={c[0] + Math.cos(i * 1.26) * tw * 0.07}
            cy={c[1] - tw * 0.02 + Math.sin(i * 1.26) * tw * 0.03}
            r={tw * 0.024}
            fill={BED_COLORS[i]}
          />
        ))}
        <Circle cx={c[0]} cy={c[1] - tw * 0.05} r={tw * 0.03} fill={ART.gold} />
      </G>,
    );
    lamp(-0.3, 0.9, 'l1', L >= 9 ? ART.gold : ART.crystal);
    lamp(0.9, -0.3, 'l2', L >= 9 ? ART.gold : ART.crystal);
  }
  // arch at the front corner (level 6+)
  if (L >= 6) {
    const l = iso(0.95, 0.75);
    const r = iso(0.95, 1.0);
    add(
      1.9,
      1.9,
      <G key="arch">
        <Line
          x1={l[0]}
          y1={l[1]}
          x2={l[0]}
          y2={l[1] - tw * 0.24}
          stroke={L >= 9 ? ART.gold : '#F5F1E8'}
          strokeWidth={tw * 0.025}
        />
        <Line
          x1={r[0]}
          y1={r[1]}
          x2={r[0]}
          y2={r[1] - tw * 0.24}
          stroke={L >= 9 ? ART.gold : '#F5F1E8'}
          strokeWidth={tw * 0.025}
        />
        <Line
          x1={l[0]}
          y1={l[1] - tw * 0.24}
          x2={(l[0] + r[0]) / 2}
          y2={l[1] - tw * 0.3}
          stroke={L >= 9 ? ART.gold : '#F5F1E8'}
          strokeWidth={tw * 0.025}
        />
        <Line
          x1={r[0]}
          y1={r[1] - tw * 0.24}
          x2={(l[0] + r[0]) / 2}
          y2={l[1] - tw * 0.3}
          stroke={L >= 9 ? ART.gold : '#F5F1E8'}
          strokeWidth={tw * 0.025}
        />
        <Circle cx={(l[0] + r[0]) / 2} cy={l[1] - tw * 0.31} r={tw * 0.02} fill="#FF6B9A" />
      </G>,
    );
    tree(-0.9, 0.35, 't4', 0.32);
  }
  // symmetrical hedges and statues (level 7+)
  if (L >= 7) {
    [-0.55, 0.55].forEach((s, i) => {
      for (let t = -0.2; t <= 0.2; t += 0.2) {
        hedge(s, -0.55 + t * 0.3 + 0.55, 'sh' + i + t, 0.07);
      }
    });
    statue(-0.8, -0.1, 's1');
    statue(-0.1, -0.8, 's2');
  }
  // pergola (level 8+)
  if (L >= 8) {
    const corners = [iso(0.62, -0.95), iso(0.95, -0.95), iso(0.95, -0.62), iso(0.62, -0.62)];
    add(
      0.8,
      -0.78,
      <G key="pergola">
        {corners.map((c, i) => (
          <Line
            key={i}
            x1={c[0]}
            y1={c[1]}
            x2={c[0]}
            y2={c[1] - tw * 0.2}
            stroke={ART.wood}
            strokeWidth={tw * 0.022}
          />
        ))}
        <Polygon
          points={P(corners.map((c) => [c[0], c[1] - tw * 0.2] as Pt))}
          fill={ART.wood}
          fillOpacity={0.55}
          stroke="#6B4A22"
          strokeWidth={1}
        />
        <Circle
          cx={corners[0][0] + tw * 0.04}
          cy={corners[0][1] - tw * 0.19}
          r={tw * 0.018}
          fill="#FF6B9A"
        />
        <Circle
          cx={corners[2][0] - tw * 0.03}
          cy={corners[2][1] - tw * 0.18}
          r={tw * 0.018}
          fill="#FFC857"
        />
      </G>,
    );
  }
  // ornamental trees and gold details (level 9+)
  if (L >= 9) {
    topiary(-0.45, 0.2, 'to1');
    topiary(0.2, -0.45, 'to2');
    topiary(0.45, 0.2, 'to3');
    topiary(-0.2, 0.45, 'to4');
  }
  // legendary centrepiece (level 10)
  if (L === 10) {
    const c = iso(0, 0);
    add(
      0.01,
      0.01,
      <G key="piece">
        <Glow
          x={c[0]}
          y={c[1] - tw * 0.12}
          rx={tw * 0.34}
          ry={tw * 0.24}
          color={ART.gold}
          strength={0.3}
        />
        <Prism cx={c[0]} y={c[1]} bw={tw * 0.2} bh={tw * 0.06} c={faces('#F3E7C4')} />
        <Prism cx={c[0]} y={c[1] - tw * 0.06} bw={tw * 0.13} bh={tw * 0.05} c={faces(ART.gold)} />
        <Crystal x={c[0]} y={c[1] - tw * 0.11} h={tw * 0.24} w={tw * 0.09} color={ART.crystal} />
      </G>,
    );
  }

  items.sort((x, y) => x.depth - y.depth);

  return (
    <G>
      {L === 10 ? (
        <Glow x={cx} y={gy} rx={tw * 0.55} ry={tw * 0.3} color={ART.gold} strength={0.12} />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.02}
        cy={gy + tw * 0.07}
        rx={tw * 0.56}
        ry={tw * 0.24}
        fill="#000"
        fillOpacity={0.16}
      />
      {/* stone kerb */}
      <Polygon
        points={P([iso(-1.04, -1.04), iso(1.04, -1.04), iso(1.04, 1.04), iso(-1.04, 1.04)])}
        fill={L >= 9 ? '#F3E7C4' : '#B9C1D1'}
      />
      <Polygon
        points={P([iso(-1, -1), iso(1, -1), iso(1, 1), iso(-1, 1)])}
        fill={L >= 3 ? '#6CC24E' : '#70C94B'}
      />
      {pathEls}
      {items.map((i) => i.el)}
    </G>
  );
}
