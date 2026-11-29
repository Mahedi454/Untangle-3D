import Svg, { Circle, Ellipse, G, Polygon, Rect } from 'react-native-svg';
import type { KingdomTheme } from '../../constants/buildings';

type Pt = [number, number];
const P = (pts: Pt[]) => pts.map((p) => `${p[0]},${p[1]}`).join(' ');
void Svg;

/** Deterministic pseudo-random 0..99 for a tile, so props stay put between renders. */
export function tileHash(col: number, row: number): number {
  return Math.abs((col * 73856093) ^ (row * 19349663) ^ 0x9e3779b9) % 100;
}

/** Small natural prop (tree, rock, flowers) that suits the island theme. */
export function Prop({
  theme,
  kind,
  cx,
  cy,
  s,
}: {
  theme: KingdomTheme;
  kind: 'tree' | 'rock' | 'flower';
  cx: number;
  cy: number;
  s: number;
}) {
  if (kind === 'rock') {
    return (
      <G>
        <Ellipse
          cx={cx + s * 0.02}
          cy={cy + s * 0.03}
          rx={s * 0.13}
          ry={s * 0.06}
          fill="rgba(0,0,0,0.18)"
        />
        <Ellipse
          cx={cx}
          cy={cy - s * 0.02}
          rx={s * 0.11}
          ry={s * 0.075}
          fill={theme === 'snow' ? '#B7C6DE' : '#9AA5B8'}
        />
        <Ellipse
          cx={cx - s * 0.03}
          cy={cy - s * 0.045}
          rx={s * 0.05}
          ry={s * 0.03}
          fill="rgba(255,255,255,0.4)"
        />
      </G>
    );
  }
  if (kind === 'flower') {
    const colors = ['#FF6B9A', '#FFC857', '#FFFFFF'];
    return (
      <G>
        {[-0.1, 0.02, 0.12].map((dx, i) => (
          <G key={i}>
            <Circle
              cx={cx + dx * s}
              cy={cy + (i % 2 ? 0.02 : -0.02) * s}
              r={s * 0.035}
              fill={colors[i]}
            />
            <Circle
              cx={cx + dx * s}
              cy={cy + (i % 2 ? 0.02 : -0.02) * s}
              r={s * 0.014}
              fill="#FFE08F"
            />
          </G>
        ))}
      </G>
    );
  }
  // tree
  if (theme === 'desert') {
    return (
      <G>
        <Ellipse cx={cx} cy={cy + s * 0.04} rx={s * 0.12} ry={s * 0.05} fill="rgba(0,0,0,0.18)" />
        <Rect
          x={cx - s * 0.03}
          y={cy - s * 0.26}
          width={s * 0.06}
          height={s * 0.28}
          rx={s * 0.03}
          fill="#3FA567"
        />
        <Rect
          x={cx - s * 0.11}
          y={cy - s * 0.17}
          width={s * 0.05}
          height={s * 0.12}
          rx={s * 0.025}
          fill="#3FA567"
        />
        <Rect
          x={cx + s * 0.06}
          y={cy - s * 0.2}
          width={s * 0.05}
          height={s * 0.12}
          rx={s * 0.025}
          fill="#3FA567"
        />
      </G>
    );
  }
  if (theme === 'snow') {
    return (
      <G>
        <Ellipse cx={cx} cy={cy + s * 0.04} rx={s * 0.13} ry={s * 0.055} fill="rgba(0,0,0,0.14)" />
        <Rect
          x={cx - s * 0.025}
          y={cy - s * 0.04}
          width={s * 0.05}
          height={s * 0.08}
          fill="#7A5A3E"
        />
        <Polygon
          points={P([
            [cx - s * 0.14, cy - s * 0.03],
            [cx + s * 0.14, cy - s * 0.03],
            [cx, cy - s * 0.2],
          ])}
          fill="#2E8F6A"
        />
        <Polygon
          points={P([
            [cx - s * 0.1, cy - s * 0.14],
            [cx + s * 0.1, cy - s * 0.14],
            [cx, cy - s * 0.3],
          ])}
          fill="#37A67A"
        />
        <Polygon
          points={P([
            [cx - s * 0.05, cy - s * 0.25],
            [cx + s * 0.05, cy - s * 0.25],
            [cx, cy - s * 0.3],
          ])}
          fill="#fff"
        />
      </G>
    );
  }
  if (theme === 'candy') {
    return (
      <G>
        <Ellipse cx={cx} cy={cy + s * 0.04} rx={s * 0.12} ry={s * 0.05} fill="rgba(0,0,0,0.14)" />
        <Rect
          x={cx - s * 0.018}
          y={cy - s * 0.2}
          width={s * 0.036}
          height={s * 0.24}
          fill="#FFF3F8"
        />
        <Circle cx={cx} cy={cy - s * 0.25} r={s * 0.11} fill="#FF5C9D" />
        <Circle cx={cx} cy={cy - s * 0.25} r={s * 0.065} fill="#FFD1E6" />
        <Circle cx={cx} cy={cy - s * 0.25} r={s * 0.025} fill="#FF5C9D" />
      </G>
    );
  }
  return (
    <G>
      <Ellipse
        cx={cx + s * 0.03}
        cy={cy + s * 0.04}
        rx={s * 0.15}
        ry={s * 0.06}
        fill="rgba(0,0,0,0.2)"
      />
      <Rect x={cx - s * 0.025} y={cy - s * 0.1} width={s * 0.05} height={s * 0.14} fill="#8A5F3E" />
      <Circle cx={cx} cy={cy - s * 0.2} r={s * 0.13} fill="#1F9A62" />
      <Circle cx={cx - s * 0.07} cy={cy - s * 0.15} r={s * 0.09} fill="#27B070" />
      <Circle cx={cx + s * 0.07} cy={cy - s * 0.16} r={s * 0.09} fill="#2BB775" />
      <Circle cx={cx - s * 0.03} cy={cy - s * 0.25} r={s * 0.04} fill="rgba(255,255,255,0.25)" />
    </G>
  );
}
