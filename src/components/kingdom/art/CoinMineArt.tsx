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
  Rect,
  faces,
  P,
} from '../artKit';
import { Cart, Coin, Glow, Hill } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 2x2 footprint. */
  tw: number;
}

/** Coin Mine: 10 levels, from a wooden mine entrance to a glowing legendary gold mine. */
export function CoinMineArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.12;
  const hillBw = tw * Math.min(0.84, 0.5 + 0.04 * (L - 1));
  const hillBh = tw * 0.16;
  const hillRh = tw * (0.2 + 0.018 * L);
  const rock = L >= 10 ? '#C9AE6A' : L >= 5 ? '#8F8A82' : L >= 3 ? '#8A8F9A' : '#9A7B5A';
  const archGold = L >= 5;
  const m = L >= 7 ? -1 : 1;
  const coinShift = L >= 7 ? tw * 0.32 : 0;
  const doorBw = hillBw;

  return (
    <G>
      {L === 10 ? (
        <Glow x={cx} y={y - tw * 0.18} rx={tw * 0.5} ry={tw * 0.36} color={ART.gold} />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.06}
        rx={tw * 0.55}
        ry={tw * 0.2}
        fill="#000"
        fillOpacity={0.22}
      />

      {/* mechanical derrick (level 6+) on the left */}
      {L >= 6 ? (
        <G>
          <Line
            x1={cx - tw * 0.36}
            y1={y + tw * 0.02}
            x2={cx - tw * 0.3}
            y2={y - tw * 0.46}
            stroke="#5B4636"
            strokeWidth={tw * 0.035}
          />
          <Line
            x1={cx - tw * 0.22}
            y1={y + tw * 0.06}
            x2={cx - tw * 0.3}
            y2={y - tw * 0.46}
            stroke="#5B4636"
            strokeWidth={tw * 0.035}
          />
          <Line
            x1={cx - tw * 0.34}
            y1={y - tw * 0.2}
            x2={cx - tw * 0.24}
            y2={y - tw * 0.2}
            stroke="#5B4636"
            strokeWidth={tw * 0.025}
          />
          <Circle
            cx={cx - tw * 0.3}
            cy={y - tw * 0.46}
            r={tw * 0.05}
            fill="#A5AEC2"
            stroke="#5E6678"
            strokeWidth={1.4}
          />
          <Circle cx={cx - tw * 0.3} cy={y - tw * 0.46} r={tw * 0.018} fill="#5E6678" />
        </G>
      ) : null}

      {/* the hill */}
      <Hill cx={cx} y={y} bw={hillBw} bh={hillBh} rh={hillRh} base={rock} />

      {/* entrance */}
      <FaceRect
        cx={cx}
        y={y}
        bw={doorBw}
        bh={hillBh}
        face="r"
        u0={0.3}
        u1={0.7}
        v0={0.1}
        v1={1}
        fill="#241B2B"
      />
      {/* timber posts (levels 1-2) or stone arch (3+) */}
      {L <= 2 ? (
        <G>
          <FaceRect
            cx={cx}
            y={y}
            bw={doorBw}
            bh={hillBh}
            face="r"
            u0={0.27}
            u1={0.32}
            v0={0.05}
            v1={1}
            fill={ART.wood}
          />
          <FaceRect
            cx={cx}
            y={y}
            bw={doorBw}
            bh={hillBh}
            face="r"
            u0={0.68}
            u1={0.73}
            v0={0.05}
            v1={1}
            fill={ART.wood}
          />
          <FaceRect
            cx={cx}
            y={y}
            bw={doorBw}
            bh={hillBh}
            face="r"
            u0={0.27}
            u1={0.73}
            v0={0.05}
            v1={0.16}
            fill="#B07A3F"
          />
        </G>
      ) : (
        <G>
          <FaceRect
            cx={cx}
            y={y}
            bw={doorBw}
            bh={hillBh}
            face="r"
            u0={0.26}
            u1={0.32}
            v0={0.02}
            v1={1}
            fill={archGold ? ART.gold : '#C9D0DE'}
          />
          <FaceRect
            cx={cx}
            y={y}
            bw={doorBw}
            bh={hillBh}
            face="r"
            u0={0.68}
            u1={0.74}
            v0={0.02}
            v1={1}
            fill={archGold ? ART.gold : '#C9D0DE'}
          />
          <FaceRect
            cx={cx}
            y={y}
            bw={doorBw}
            bh={hillBh}
            face="r"
            u0={0.26}
            u1={0.74}
            v0={0.02}
            v1={0.14}
            fill={archGold ? ART.gold : '#C9D0DE'}
          />
        </G>
      )}

      {/* reinforced beams (level 4+) */}
      {L >= 4 && L < 9 ? (
        <G>
          <Line
            x1={cx + tw * 0.04}
            y1={y - hillBh * 0.95}
            x2={cx + tw * 0.22}
            y2={y + tw * 0.02}
            stroke={ART.wood}
            strokeWidth={tw * 0.025}
          />
          <Line
            x1={cx + tw * 0.22}
            y1={y - hillBh * 0.95}
            x2={cx + tw * 0.04}
            y2={y + tw * 0.02}
            stroke={ART.wood}
            strokeWidth={tw * 0.025}
          />
        </G>
      ) : null}

      {/* conveyor belt with gold crates (level 7+), in front of the hill */}
      {L >= 7 ? (
        <G>
          <Polygon
            points={P([
              [cx + tw * 0.14, y + tw * 0.0],
              [cx + tw * 0.5, y + tw * 0.18],
              [cx + tw * 0.5, y + tw * 0.26],
              [cx + tw * 0.14, y + tw * 0.08],
            ])}
            fill="#2E2B3A"
          />
          {[0.24, 0.34, 0.43].map((u) => (
            <Rect
              key={u}
              x={cx + tw * u - tw * 0.03}
              y={y + tw * (u - 0.14) * 0.5 - tw * 0.04}
              width={tw * 0.07}
              height={tw * 0.06}
              fill={ART.gold}
              stroke="#B8860B"
              strokeWidth={0.8}
            />
          ))}
        </G>
      ) : null}

      {/* mining cart on rails (level 2+); from level 7 it moves to the left of the entrance */}
      {L >= 2 ? (
        <G>
          <Line
            x1={cx + m * tw * 0.14}
            y1={y + tw * 0.16}
            x2={cx + m * tw * 0.42}
            y2={y + tw * 0.3}
            stroke="#3B3F4C"
            strokeWidth={1.6}
          />
          <Line
            x1={cx + m * tw * 0.2}
            y1={y + tw * 0.12}
            x2={cx + m * tw * 0.48}
            y2={y + tw * 0.26}
            stroke="#3B3F4C"
            strokeWidth={1.6}
          />
          <Cart
            x={cx + m * tw * 0.32}
            y={y + tw * 0.2}
            s={tw * 0.27}
            load={L >= 5 ? ART.gold : '#7D6A4A'}
          />
        </G>
      ) : null}

      {/* gold nuggets and sign (level 5+) */}
      {L >= 5 ? (
        <G>
          <Coin x={cx - tw * 0.2 + coinShift} y={y + tw * 0.2} r={tw * 0.04} />
          <Coin x={cx - tw * 0.13 + coinShift} y={y + tw * 0.23} r={tw * 0.035} />
          <Coin x={cx - tw * 0.27 + coinShift} y={y + tw * 0.17} r={tw * 0.032} />
        </G>
      ) : null}

      {/* shed with chimney (level 8+) */}
      {L >= 8 ? (
        <G>
          <Prism
            cx={cx + tw * 0.34}
            y={y - tw * 0.02}
            bw={tw * 0.28}
            bh={tw * 0.2}
            c={faces(ART.warmWhite)}
          />
          <Pyramid
            cx={cx + tw * 0.34}
            y={y - tw * 0.02}
            bw={tw * 0.31}
            bh={tw * 0.2}
            rh={tw * 0.12}
            c={faces(L >= 9 ? ART.royalBlue : '#B5523B')}
          />
        </G>
      ) : null}

      {/* royal pillars and flags (level 9+) */}
      {L >= 9 ? (
        <G>
          <Prism
            cx={cx - tw * 0.12}
            y={y + tw * 0.2}
            bw={tw * 0.06}
            bh={tw * 0.2}
            c={faces(ART.gold)}
          />
          <Prism
            cx={cx + tw * 0.12}
            y={y + tw * 0.2}
            bw={tw * 0.06}
            bh={tw * 0.2}
            c={faces(ART.gold)}
          />
          <Flag x={cx + tw * 0.34} y={y - tw * 0.22} size={tw * 0.2} />
        </G>
      ) : null}

      {/* legendary: gold arch glow, gems */}
      {L === 10 ? (
        <G>
          <Polygon
            points={P([
              [cx, y - tw * 0.52],
              [cx + tw * 0.045, y - tw * 0.45],
              [cx, y - tw * 0.38],
              [cx - tw * 0.045, y - tw * 0.45],
            ])}
            fill={ART.crystal}
            stroke="#FFFFFF"
            strokeWidth={1}
          />
          <Coin x={cx - tw * 0.04} y={y + tw * 0.27} r={tw * 0.05} />
          <Coin x={cx + tw * 0.05} y={y + tw * 0.3} r={tw * 0.045} />
        </G>
      ) : null}
    </G>
  );
}
