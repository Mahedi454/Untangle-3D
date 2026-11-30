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
} from '../artKit';
import { Crystal, Glow, Hill } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 2x2 footprint. */
  tw: number;
}

const BLUE = '#3FA9FF';
const PURPLE = '#8E5CFF';
const PINK = '#FF7BC8';

/** Gem Mine: 10 levels, from a small crystal cave to floating legendary crystals. */
export function GemMineArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.12;
  const hillBw = tw * Math.min(0.82, 0.5 + 0.035 * (L - 1));
  const hillBh = tw * 0.15;
  const hillRh = tw * (L >= 7 ? 0.3 : 0.25);
  const rock = L >= 9 ? '#9AA0B5' : '#7E8797';

  return (
    <G>
      {L >= 8 ? (
        <Glow
          x={cx}
          y={y - tw * 0.2}
          rx={tw * 0.5}
          ry={tw * 0.36}
          color={ART.crystal}
          strength={L === 10 ? 0.34 : 0.24}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.06}
        rx={tw * 0.54}
        ry={tw * 0.2}
        fill="#000"
        fillOpacity={0.22}
      />

      {/* giant crystal pillars behind the hill (level 7+) */}
      {L >= 7 ? (
        <G>
          <Crystal
            x={cx - tw * 0.22}
            y={y - tw * 0.06}
            h={tw * 0.52}
            w={tw * 0.16}
            color={BLUE}
            tilt={-tw * 0.03}
          />
          <Crystal
            x={cx + tw * 0.2}
            y={y - tw * 0.04}
            h={tw * 0.6}
            w={tw * 0.18}
            color={PURPLE}
            tilt={tw * 0.03}
          />
          {L >= 8 ? (
            <Crystal x={cx} y={y - tw * 0.1} h={tw * 0.66} w={tw * 0.2} color={ART.crystal} />
          ) : null}
        </G>
      ) : null}

      {/* stone gateway and dome (level 9+) */}
      {L >= 9 ? (
        <G>
          <Prism
            cx={cx - tw * 0.36}
            y={y + tw * 0.08}
            bw={tw * 0.12}
            bh={tw * 0.3}
            c={faces(ART.warmWhite)}
          />
          <Prism
            cx={cx + tw * 0.36}
            y={y + tw * 0.08}
            bw={tw * 0.12}
            bh={tw * 0.3}
            c={faces(ART.warmWhite)}
          />
          <Ellipse
            cx={cx - tw * 0.36}
            cy={y - tw * 0.24}
            rx={tw * 0.07}
            ry={tw * 0.05}
            fill={ART.gold}
          />
          <Ellipse
            cx={cx + tw * 0.36}
            cy={y - tw * 0.24}
            rx={tw * 0.07}
            ry={tw * 0.05}
            fill={ART.gold}
          />
        </G>
      ) : null}

      <Hill cx={cx} y={y} bw={hillBw} bh={hillBh} rh={hillRh} base={rock} />

      {/* cave entrance */}
      <FaceRect
        cx={cx}
        y={y}
        bw={hillBw}
        bh={hillBh}
        face="r"
        u0={0.3}
        u1={0.7}
        v0={0.08}
        v1={1}
        fill="#1E1A33"
      />
      {L >= 4 ? (
        <G>
          <FaceRect
            cx={cx}
            y={y}
            bw={hillBw}
            bh={hillBh}
            face="r"
            u0={0.27}
            u1={0.32}
            v0={0.03}
            v1={1}
            fill={ART.wood}
          />
          <FaceRect
            cx={cx}
            y={y}
            bw={hillBw}
            bh={hillBh}
            face="r"
            u0={0.68}
            u1={0.73}
            v0={0.03}
            v1={1}
            fill={ART.wood}
          />
          <FaceRect
            cx={cx}
            y={y}
            bw={hillBw}
            bh={hillBh}
            face="r"
            u0={0.27}
            u1={0.73}
            v0={0.03}
            v1={0.14}
            fill="#B07A3F"
          />
        </G>
      ) : null}
      {/* inner glow */}
      {L >= 2 ? (
        <Ellipse
          cx={cx + tw * 0.07}
          cy={y - tw * 0.01}
          rx={tw * 0.05}
          ry={tw * 0.03}
          fill={ART.crystal}
          fillOpacity={0.55}
        />
      ) : null}

      {/* crystal clusters around the entrance: level 1 one, level 2 blue, level 3 purple */}
      <Crystal
        x={cx - tw * 0.2}
        y={y + tw * 0.16}
        h={tw * 0.22}
        w={tw * 0.09}
        color={L >= 3 ? PURPLE : BLUE}
      />
      {L >= 2 ? (
        <Crystal
          x={cx - tw * 0.12}
          y={y + tw * 0.2}
          h={tw * 0.15}
          w={tw * 0.07}
          color={BLUE}
          tilt={tw * 0.01}
        />
      ) : null}
      {L >= 2 ? (
        <Crystal
          x={cx + tw * 0.2}
          y={y + tw * 0.2}
          h={tw * 0.28}
          w={tw * 0.1}
          color={BLUE}
          tilt={-tw * 0.01}
        />
      ) : null}
      {L >= 2 ? (
        <Crystal x={cx + tw * 0.1} y={y + tw * 0.24} h={tw * 0.17} w={tw * 0.07} color={BLUE} />
      ) : null}
      {L >= 3 ? (
        <Crystal x={cx + tw * 0.3} y={y + tw * 0.17} h={tw * 0.26} w={tw * 0.09} color={PURPLE} />
      ) : null}
      {L >= 3 ? (
        <Crystal x={cx - tw * 0.3} y={y + tw * 0.15} h={tw * 0.2} w={tw * 0.08} color={PURPLE} />
      ) : null}
      {L >= 5 ? (
        <Crystal
          x={cx - tw * 0.36}
          y={y + tw * 0.1}
          h={tw * 0.24}
          w={tw * 0.09}
          color={PINK}
          tilt={-tw * 0.01}
        />
      ) : null}

      {/* extraction platform and pulley (level 4+) */}
      {L >= 4 && L < 6 ? (
        <G>
          <Prism
            cx={cx + tw * 0.34}
            y={y + tw * 0.1}
            bw={tw * 0.22}
            bh={tw * 0.04}
            c={faces(ART.wood)}
          />
          <Line
            x1={cx + tw * 0.3}
            y1={y + tw * 0.08}
            x2={cx + tw * 0.3}
            y2={y - tw * 0.18}
            stroke="#5B4636"
            strokeWidth={tw * 0.03}
          />
          <Line
            x1={cx + tw * 0.3}
            y1={y - tw * 0.18}
            x2={cx + tw * 0.4}
            y2={y - tw * 0.14}
            stroke="#5B4636"
            strokeWidth={tw * 0.025}
          />
        </G>
      ) : null}

      {/* colourful workshop with crystal roof (level 5) */}
      {L === 5 ? (
        <G>
          <Prism
            cx={cx - tw * 0.36}
            y={y + tw * 0.1}
            bw={tw * 0.24}
            bh={tw * 0.18}
            c={faces(ART.warmWhite)}
          />
          <Pyramid
            cx={cx - tw * 0.36}
            y={y + tw * 0.1}
            bw={tw * 0.27}
            bh={tw * 0.18}
            rh={tw * 0.1}
            c={faces(ART.royalPurple)}
          />
        </G>
      ) : null}

      {/* advanced machinery (level 6+): derrick and glowing tanks */}
      {L >= 6 ? (
        <G>
          <Line
            x1={cx + tw * 0.28}
            y1={y + tw * 0.1}
            x2={cx + tw * 0.34}
            y2={y - tw * 0.34}
            stroke="#A5AEC2"
            strokeWidth={tw * 0.03}
          />
          <Line
            x1={cx + tw * 0.42}
            y1={y + tw * 0.14}
            x2={cx + tw * 0.34}
            y2={y - tw * 0.34}
            stroke="#A5AEC2"
            strokeWidth={tw * 0.03}
          />
          <Circle cx={cx + tw * 0.34} cy={y - tw * 0.34} r={tw * 0.04} fill="#5E6678" />
          <Rect
            x={cx + tw * 0.22}
            y={y + tw * 0.06}
            width={tw * 0.08}
            height={tw * 0.1}
            rx={tw * 0.02}
            fill={ART.skyBlue}
          />
          <Rect
            x={cx + tw * 0.44}
            y={y + tw * 0.1}
            width={tw * 0.07}
            height={tw * 0.09}
            rx={tw * 0.02}
            fill={PINK}
          />
        </G>
      ) : null}

      {/* lamps (level 8+) */}
      {L >= 8 ? (
        <G>
          <Line
            x1={cx - tw * 0.18}
            y1={y + tw * 0.26}
            x2={cx - tw * 0.18}
            y2={y + tw * 0.08}
            stroke="#4B5470"
            strokeWidth={1.6}
          />
          <Circle cx={cx - tw * 0.18} cy={y + tw * 0.07} r={tw * 0.03} fill={ART.crystal} />
        </G>
      ) : null}

      {/* floating legendary crystals (level 10) */}
      {L === 10 ? (
        <G>
          {[
            [-0.26, -0.52, 0.07],
            [0.26, -0.58, 0.08],
            [-0.12, -0.7, 0.06],
            [0.1, -0.8, 0.05],
          ].map(([dx, dy, s], i) => (
            <G key={i}>
              <Polygon
                points={P([
                  [cx + tw * dx, y + tw * dy - tw * s],
                  [cx + tw * dx + tw * s * 0.7, y + tw * dy],
                  [cx + tw * dx, y + tw * dy + tw * s],
                  [cx + tw * dx - tw * s * 0.7, y + tw * dy],
                ])}
                fill={i % 2 ? PINK : ART.crystal}
                stroke="#FFFFFF"
                strokeWidth={1}
              />
              <Ellipse
                cx={cx + tw * dx}
                cy={y + tw * dy + tw * s * 1.6}
                rx={tw * 0.03}
                ry={tw * 0.012}
                fill="#000"
                fillOpacity={0.15}
              />
            </G>
          ))}
        </G>
      ) : null}
    </G>
  );
}
