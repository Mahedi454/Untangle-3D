import {
  ART,
  Circle,
  Ellipse,
  FaceRect,
  Flag,
  G,
  Line,
  Polygon,
  Prism,
  Pyramid,
  faces,
  onFace,
  P,
  type Pt,
} from '../artKit';
import { Bush, Crystal, Flowers, Fence, Glow, Tree } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 2x2 footprint. */
  tw: number;
}

/** Windmill: 10 levels, from a simple wooden mill to a grand royal windmill. */
export function WindmillArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.14;
  const baseH = L >= 3 ? tw * 0.05 : 0;
  const lowBw = tw * (L <= 2 ? 0.4 + 0.04 * L : 0.54 + (L >= 7 ? 0.04 : 0));
  const lowH = tw * (L <= 2 ? 0.16 : 0.2);
  const upBw = lowBw * 0.74;
  const upH = tw * (L >= 7 ? 0.32 : 0.24);
  const lowY = y - baseH;
  const upY = lowY - lowH;

  const lowColor =
    L <= 2
      ? ART.wood
      : L <= 4
        ? ART.stone
        : L <= 6
          ? '#F6E3B0'
          : L <= 8
            ? ART.warmWhite
            : ART.warmWhite;
  const upColor =
    L <= 4
      ? '#B07A3F'
      : L === 5
        ? '#F6C7A2'
        : L === 6
          ? '#BFE8C8'
          : L <= 8
            ? '#EADFC8'
            : ART.warmWhite;
  const roofColor =
    L === 1
      ? '#C9A25A'
      : L <= 3
        ? '#7A4A2A'
        : L <= 6
          ? '#B5523B'
          : L <= 8
            ? '#D9603B'
            : ART.royalBlue;
  const roofRise = tw * (L >= 7 ? 0.2 : 0.17);

  // blades
  const hub = onFace(cx, upY, upBw, upH, 'r', 0.5, 0.2);
  const bl = tw * (L <= 1 ? 0.26 : L <= 2 ? 0.3 : L <= 3 ? 0.34 : L <= 7 ? 0.37 : 0.43);
  const sailW = tw * (L <= 1 ? 0.04 : L <= 2 ? 0.055 : L <= 6 ? 0.07 : 0.09);
  const sailColor = L >= 9 ? ART.skyBlue : '#F5F1E8';
  const frame = L >= 9 ? ART.gold : '#7A4A2A';
  const angles = [0.45, 0.45 + Math.PI / 2, 0.45 + Math.PI, 0.45 + (3 * Math.PI) / 2];

  return (
    <G>
      {L === 10 ? (
        <Glow
          x={cx}
          y={y - tw * 0.3}
          rx={tw * 0.55}
          ry={tw * 0.42}
          color={ART.gold}
          strength={0.24}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.1}
        rx={tw * 0.56}
        ry={tw * 0.21}
        fill="#000"
        fillOpacity={0.2}
      />

      {/* garden behind and beside the mill (level 5+) */}
      {L >= 8 ? <Tree x={cx - tw * 0.4} y={y + tw * 0.04} s={tw * 0.7} /> : null}
      {L >= 7 && L < 8 ? <Bush x={cx - tw * 0.4} y={y + tw * 0.06} r={tw * 0.06} /> : null}

      {/* stone foundation (level 3+) */}
      {baseH > 0 ? (
        <Prism
          cx={cx}
          y={y}
          bw={lowBw * 1.14}
          bh={baseH}
          c={faces(L >= 9 ? ART.warmWhite : '#8E98A8')}
        />
      ) : null}

      {/* tower */}
      <Prism cx={cx} y={lowY} bw={lowBw} bh={lowH} c={faces(lowColor)} />
      <Prism cx={cx} y={upY} bw={upBw} bh={upH} c={faces(upColor)} />

      {/* decorative trim (level 5+) */}
      {L >= 5 ? (
        <FaceRect
          cx={cx}
          y={upY}
          bw={upBw}
          bh={upH}
          face="l"
          u0={0}
          u1={1}
          v0={0.84}
          v1={0.94}
          fill={L >= 9 ? ART.gold : ART.royalBlue}
        />
      ) : null}
      {L >= 5 ? (
        <FaceRect
          cx={cx}
          y={upY}
          bw={upBw}
          bh={upH}
          face="r"
          u0={0}
          u1={1}
          v0={0.84}
          v1={0.94}
          fill={L >= 9 ? ART.gold : ART.royalBlue}
        />
      ) : null}

      {/* balcony ring (level 7+) */}
      {L >= 7 ? (
        <Prism
          cx={cx}
          y={upY + tw * 0.01}
          bw={upBw * 1.22}
          bh={tw * 0.02}
          c={faces(L >= 9 ? ART.gold : ART.wood)}
        />
      ) : null}

      {/* door and windows */}
      <FaceRect
        cx={cx}
        y={lowY}
        bw={lowBw}
        bh={lowH}
        face="r"
        u0={0.4}
        u1={0.62}
        v0={0.3}
        v1={1}
        fill="#4A2F18"
      />
      {L >= 4 ? (
        <FaceRect
          cx={cx}
          y={lowY}
          bw={lowBw}
          bh={lowH}
          face="l"
          u0={0.3}
          u1={0.7}
          v0={0.3}
          v1={0.62}
          fill={ART.skyBlue}
        />
      ) : null}
      {L >= 4 ? (
        <FaceRect
          cx={cx}
          y={upY}
          bw={upBw}
          bh={upH}
          face="l"
          u0={0.35}
          u1={0.65}
          v0={0.3}
          v1={0.55}
          fill={ART.skyBlue}
        />
      ) : null}

      {/* roof */}
      <Pyramid cx={cx} y={upY - upH} bw={upBw * 1.1} bh={0} rh={roofRise} c={faces(roofColor)} />
      {L >= 4 ? (
        <Circle
          cx={cx}
          cy={upY - upH - roofRise - tw * 0.01}
          r={tw * (L >= 9 ? 0.03 : 0.022)}
          fill={L >= 9 ? ART.gold : '#7A4A2A'}
        />
      ) : null}
      {L >= 9 ? (
        <G>
          <Line
            x1={cx - upBw * 0.55}
            y1={upY - upH}
            x2={cx}
            y2={upY - upH + upBw * 0.27}
            stroke={ART.gold}
            strokeWidth={2}
          />
          <Line
            x1={cx + upBw * 0.55}
            y1={upY - upH}
            x2={cx}
            y2={upY - upH + upBw * 0.27}
            stroke={ART.gold}
            strokeWidth={2}
          />
        </G>
      ) : null}

      {/* blades with cloth sails */}
      <G>
        {angles.map((a, i) => {
          const d: Pt = [Math.cos(a), Math.sin(a)];
          const p: Pt = [-Math.sin(a), Math.cos(a)];
          const s0: Pt = [hub[0] + d[0] * bl * 0.22, hub[1] + d[1] * bl * 0.22];
          const s1: Pt = [hub[0] + d[0] * bl, hub[1] + d[1] * bl];
          return (
            <G key={i}>
              <Polygon
                points={P([
                  s0,
                  s1,
                  [s1[0] + p[0] * sailW, s1[1] + p[1] * sailW],
                  [s0[0] + p[0] * sailW, s0[1] + p[1] * sailW],
                ])}
                fill={sailColor}
                stroke={frame}
                strokeWidth={1}
              />
              {L >= 8 ? (
                <Line
                  x1={s0[0] + p[0] * sailW * 0.5}
                  y1={s0[1] + p[1] * sailW * 0.5}
                  x2={s1[0] + p[0] * sailW * 0.5}
                  y2={s1[1] + p[1] * sailW * 0.5}
                  stroke={L >= 9 ? ART.gold : ART.royalBlue}
                  strokeWidth={1.4}
                />
              ) : null}
              <Line
                x1={hub[0]}
                y1={hub[1]}
                x2={s1[0]}
                y2={s1[1]}
                stroke={frame}
                strokeWidth={tw * 0.022}
                strokeLinecap="round"
              />
            </G>
          );
        })}
        <Circle
          cx={hub[0]}
          cy={hub[1]}
          r={tw * 0.04}
          fill={L >= 9 ? ART.gold : '#5B3A1E'}
          stroke="#2B2A3A"
          strokeWidth={1}
        />
      </G>

      {/* garden (level 5+) */}
      {L >= 5 ? <Flowers x={cx + tw * 0.36} y={y + tw * 0.2} s={tw * 0.1} /> : null}
      {L >= 5 ? <Flowers x={cx - tw * 0.3} y={y + tw * 0.24} s={tw * 0.1} /> : null}
      {L >= 6 ? (
        <Fence cx={cx} y={y + tw * 0.1} bw={tw * 0.96} color={L >= 9 ? '#FFF1C9' : ART.warmWhite} />
      ) : null}
      {L >= 6 ? (
        <G>
          <Ellipse
            cx={cx + tw * 0.22}
            cy={y + tw * 0.2}
            rx={tw * 0.035}
            ry={tw * 0.025}
            fill="#E6D3A3"
            stroke="#B59A5A"
            strokeWidth={0.8}
          />
          <Ellipse
            cx={cx + tw * 0.28}
            cy={y + tw * 0.23}
            rx={tw * 0.03}
            ry={tw * 0.022}
            fill="#E6D3A3"
            stroke="#B59A5A"
            strokeWidth={0.8}
          />
        </G>
      ) : null}
      {L >= 9 ? <Bush x={cx + tw * 0.46} y={y + tw * 0.1} r={tw * 0.06} color="#2F7D3A" /> : null}

      {/* lanterns (level 7+) */}
      {L >= 7 ? (
        <G>
          <Line
            x1={cx - tw * 0.18}
            y1={y + tw * 0.3}
            x2={cx - tw * 0.18}
            y2={y + tw * 0.18}
            stroke="#4B5470"
            strokeWidth={1.5}
          />
          <Circle
            cx={cx - tw * 0.18}
            cy={y + tw * 0.17}
            r={tw * 0.024}
            fill={L >= 9 ? ART.gold : '#FFE08F'}
          />
        </G>
      ) : null}
      {L >= 8 ? (
        <G>
          <Line
            x1={cx + tw * 0.14}
            y1={y + tw * 0.36}
            x2={cx + tw * 0.14}
            y2={y + tw * 0.24}
            stroke="#4B5470"
            strokeWidth={1.5}
          />
          <Circle
            cx={cx + tw * 0.14}
            cy={y + tw * 0.23}
            r={tw * 0.024}
            fill={L >= 9 ? ART.gold : '#FFE08F'}
          />
        </G>
      ) : null}

      {/* flag / crystal finial (level 10) */}
      {L === 10 ? (
        <G>
          <Crystal
            x={cx}
            y={upY - upH - roofRise - tw * 0.03}
            h={tw * 0.16}
            w={tw * 0.07}
            color={ART.crystal}
          />
          <Flag x={cx + upBw * 0.6} y={upY - upH * 0.4} size={tw * 0.2} />
        </G>
      ) : null}
    </G>
  );
}
