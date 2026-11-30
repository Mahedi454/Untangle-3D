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
  faces,
  onFace,
  P,
} from '../artKit';
import { Bush, Fence, Flowers, Glow, Tree } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 1x1 footprint. */
  tw: number;
}

const THATCH = '#C9A25A';

/** Small House: 10 levels, from a wooden cottage to a premium village residence. */
export function SmallHouseArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const two = L >= 7;
  const y = cy + tw * 0.06;

  const wallBw = tw * (L <= 1 ? 0.4 : L <= 2 ? 0.44 : L <= 3 ? 0.48 : L <= 6 ? 0.54 : 0.56);
  const wallH = tw * (L <= 2 ? 0.17 : L <= 4 ? 0.22 : two ? 0.2 : 0.26);
  const baseH = L >= 3 ? tw * 0.045 : 0;
  const wall =
    L <= 2
      ? '#B07A3F'
      : L <= 4
        ? '#C89A68'
        : L === 5
          ? '#F6C7A2'
          : L === 6
            ? '#BFE8C8'
            : ART.warmWhite;
  const roof =
    L === 1
      ? THATCH
      : L === 2
        ? '#7A4A2A'
        : L <= 4
          ? '#B5523B'
          : L <= 6
            ? '#2FA39A'
            : L === 7
              ? '#D9603B'
              : L === 8
                ? ART.skyBlue
                : ART.royalBlue;
  const roofRise = tw * (two ? 0.17 : 0.18);
  const wallY = y - baseH;
  const upperBw = wallBw * 0.88;
  const upperH = tw * 0.17;
  const topY = two ? wallY - wallH : wallY;
  const topBw = two ? upperBw : wallBw;
  const topH = two ? upperH : wallH;
  const gold = L >= 9;

  return (
    <G>
      {L === 10 ? (
        <Glow
          x={cx}
          y={y - tw * 0.18}
          rx={tw * 0.42}
          ry={tw * 0.3}
          color={ART.gold}
          strength={0.2}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.08}
        rx={tw * 0.52}
        ry={tw * 0.2}
        fill="#000"
        fillOpacity={0.2}
      />

      {/* garden behind the house */}
      {L >= 9 ? <Tree x={cx - tw * 0.32} y={y + tw * 0.02} s={tw * 0.7} /> : null}
      {L >= 6 && L < 9 ? <Bush x={cx - tw * 0.34} y={y + tw * 0.04} r={tw * 0.07} /> : null}

      {/* stone foundation */}
      {baseH > 0 ? (
        <Prism cx={cx} y={y} bw={wallBw * 1.08} bh={baseH} c={faces('#8E98A8')} />
      ) : null}

      {/* walls */}
      <Prism cx={cx} y={wallY} bw={wallBw} bh={wallH} c={faces(wall)} />
      {L >= 3 && L <= 4 ? (
        <FaceRect
          cx={cx}
          y={wallY}
          bw={wallBw}
          bh={wallH}
          face="l"
          u0={0}
          u1={1}
          v0={0.62}
          v1={1}
          fill="#8E98A8"
        />
      ) : null}
      {two ? (
        <Prism
          cx={cx}
          y={topY}
          bw={topBw}
          bh={topH}
          c={faces(L >= 9 ? ART.warmWhite : '#EADFC8')}
        />
      ) : null}

      {/* roof */}
      <Pyramid cx={cx} y={topY} bw={topBw * 1.1} bh={topH} rh={roofRise} c={faces(roof)} />
      {gold ? (
        <G>
          <Line
            x1={cx - topBw * 0.55}
            y1={topY - topH}
            x2={cx}
            y2={topY - topH + topBw * 0.275}
            stroke={ART.gold}
            strokeWidth={2}
          />
          <Line
            x1={cx + topBw * 0.55}
            y1={topY - topH}
            x2={cx}
            y2={topY - topH + topBw * 0.275}
            stroke={ART.gold}
            strokeWidth={2}
          />
          <Circle cx={cx} cy={topY - topH - roofRise - tw * 0.01} r={tw * 0.025} fill={ART.gold} />
        </G>
      ) : null}

      {/* door */}
      <FaceRect
        cx={cx}
        y={wallY}
        bw={wallBw}
        bh={wallH}
        face="r"
        u0={0.38}
        u1={0.62}
        v0={0.4}
        v1={1}
        fill={gold ? ART.gold : '#5B3A1E'}
      />
      {/* windows, with shutters from level 3 */}
      {L >= 2 ? (
        <FaceRect
          cx={cx}
          y={wallY}
          bw={wallBw}
          bh={wallH}
          face="l"
          u0={0.3}
          u1={0.7}
          v0={0.28}
          v1={0.62}
          fill={ART.skyBlue}
        />
      ) : null}
      {L >= 3 ? (
        <G>
          <FaceRect
            cx={cx}
            y={wallY}
            bw={wallBw}
            bh={wallH}
            face="l"
            u0={0.22}
            u1={0.29}
            v0={0.26}
            v1={0.64}
            fill={ART.wood}
          />
          <FaceRect
            cx={cx}
            y={wallY}
            bw={wallBw}
            bh={wallH}
            face="l"
            u0={0.71}
            u1={0.78}
            v0={0.26}
            v1={0.64}
            fill={ART.wood}
          />
        </G>
      ) : null}
      {L >= 4 ? (
        <FaceRect
          cx={cx}
          y={wallY}
          bw={wallBw}
          bh={wallH}
          face="r"
          u0={0.1}
          u1={0.28}
          v0={0.3}
          v1={0.62}
          fill={ART.skyBlue}
        />
      ) : null}
      {two ? (
        <FaceRect
          cx={cx}
          y={topY}
          bw={topBw}
          bh={topH}
          face="l"
          u0={0.3}
          u1={0.7}
          v0={0.25}
          v1={0.62}
          fill={ART.skyBlue}
        />
      ) : null}

      {/* balcony (level 7+) */}
      {two ? (
        <G>
          <Polygon
            points={P([
              onFace(cx, topY, topBw, topH, 'r', 0.15, 1),
              onFace(cx, topY, topBw, topH, 'r', 0.85, 1),
              [
                onFace(cx, topY, topBw, topH, 'r', 0.85, 1)[0] + tw * 0.07,
                onFace(cx, topY, topBw, topH, 'r', 0.85, 1)[1] + tw * 0.035,
              ],
              [
                onFace(cx, topY, topBw, topH, 'r', 0.15, 1)[0] + tw * 0.07,
                onFace(cx, topY, topBw, topH, 'r', 0.15, 1)[1] + tw * 0.035,
              ],
            ])}
            fill={L >= 9 ? ART.gold : ART.wood}
          />
        </G>
      ) : null}

      {/* chimney (level 3+) */}
      {L >= 3 ? (
        <G>
          <Prism
            cx={cx + tw * 0.12}
            y={topY - topH - tw * 0.04}
            bw={tw * 0.08}
            bh={tw * 0.14}
            c={faces('#8E98B0')}
          />
          <Circle
            cx={cx + tw * 0.12}
            cy={topY - topH - tw * 0.2}
            r={tw * 0.03}
            fill="#FFFFFF"
            fillOpacity={0.7}
          />
          <Circle
            cx={cx + tw * 0.14}
            cy={topY - topH - tw * 0.26}
            r={tw * 0.04}
            fill="#FFFFFF"
            fillOpacity={0.45}
          />
        </G>
      ) : null}

      {/* garden details */}
      {L >= 5 ? <Flowers x={cx - tw * 0.3} y={y + tw * 0.2} s={tw * 0.1} /> : null}
      {L >= 7 ? <Flowers x={cx + tw * 0.28} y={y + tw * 0.22} s={tw * 0.11} /> : null}
      {L >= 8 ? <Flowers x={cx} y={y + tw * 0.3} s={tw * 0.11} /> : null}
      {L >= 6 ? (
        <Fence cx={cx} y={y + tw * 0.08} bw={tw * 0.9} color={gold ? '#FFF1C9' : ART.warmWhite} />
      ) : null}
      {L >= 9 ? <Tree x={cx + tw * 0.4} y={y + tw * 0.14} s={tw * 0.6} /> : null}

      {/* gold shutters and garden arch (level 10) */}
      {L === 10 ? (
        <G>
          <FaceRect
            cx={cx}
            y={topY}
            bw={topBw}
            bh={topH}
            face="l"
            u0={0.2}
            u1={0.27}
            v0={0.22}
            v1={0.66}
            fill={ART.gold}
          />
          <FaceRect
            cx={cx}
            y={topY}
            bw={topBw}
            bh={topH}
            face="l"
            u0={0.73}
            u1={0.8}
            v0={0.22}
            v1={0.66}
            fill={ART.gold}
          />
          <Line
            x1={cx - tw * 0.1}
            y1={y + tw * 0.4}
            x2={cx - tw * 0.1}
            y2={y + tw * 0.28}
            stroke={ART.gold}
            strokeWidth={tw * 0.03}
          />
          <Line
            x1={cx + tw * 0.1}
            y1={y + tw * 0.4}
            x2={cx + tw * 0.1}
            y2={y + tw * 0.28}
            stroke={ART.gold}
            strokeWidth={tw * 0.03}
          />
          <Line
            x1={cx - tw * 0.1}
            y1={y + tw * 0.28}
            x2={cx + tw * 0.1}
            y2={y + tw * 0.28}
            stroke={ART.gold}
            strokeWidth={tw * 0.03}
          />
          <Circle cx={cx} cy={y + tw * 0.27} r={tw * 0.03} fill={ART.gold} />
        </G>
      ) : null}

      {/* lanterns (level 10) */}
      {L === 10 ? (
        <G>
          <Line
            x1={cx - tw * 0.18}
            y1={y + tw * 0.3}
            x2={cx - tw * 0.18}
            y2={y + tw * 0.2}
            stroke="#4B5470"
            strokeWidth={1.4}
          />
          <Circle cx={cx - tw * 0.18} cy={y + tw * 0.19} r={tw * 0.025} fill={ART.gold} />
          <Line
            x1={cx + tw * 0.18}
            y1={y + tw * 0.34}
            x2={cx + tw * 0.18}
            y2={y + tw * 0.24}
            stroke="#4B5470"
            strokeWidth={1.4}
          />
          <Circle cx={cx + tw * 0.18} cy={y + tw * 0.23} r={tw * 0.025} fill={ART.gold} />
        </G>
      ) : null}
    </G>
  );
}
