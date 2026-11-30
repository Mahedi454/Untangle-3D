import { ART, Circle, Ellipse, G, Line, Path, Polygon, Prism, Rect, faces, P } from '../artKit';
import { Crystal, Flowers, Glow } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 1x1 footprint. */
  tw: number;
}

const STONE = '#B9C1D1';
const STONE_DARK = '#8E98A8';
const WATER = '#4DB8FF';

function Basin({
  x,
  y,
  rx,
  rim,
  rimDark,
  water = WATER,
  depth,
}: {
  x: number;
  y: number;
  rx: number;
  rim: string;
  rimDark: string;
  water?: string;
  depth: number;
}) {
  const ry = rx * 0.5;
  return (
    <G>
      {/* outer wall */}
      <Ellipse cx={x} cy={y + depth} rx={rx} ry={ry} fill={rimDark} />
      <Polygon
        points={P([
          [x - rx, y],
          [x + rx, y],
          [x + rx, y + depth],
          [x - rx, y + depth],
        ])}
        fill={rimDark}
      />
      <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill={rim} />
      <Ellipse cx={x} cy={y} rx={rx * 0.84} ry={ry * 0.82} fill={water} />
      <Ellipse
        cx={x - rx * 0.25}
        cy={y - ry * 0.2}
        rx={rx * 0.3}
        ry={ry * 0.15}
        fill="#FFFFFF"
        fillOpacity={0.55}
      />
    </G>
  );
}

/** A falling stream: a soft arc of water from (x1, y1) to (x2, y2). */
function Stream({
  x1,
  y1,
  x2,
  y2,
  lift,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  lift: number;
}) {
  const mx = (x1 + x2) / 2;
  const my = Math.min(y1, y2) - lift;
  return (
    <Path
      d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
      stroke="#BFEAFF"
      strokeWidth={2.2}
      fill="none"
      strokeLinecap="round"
    />
  );
}

/** Fountain: 10 levels, from a small stone fountain to a magnificent crystal centrepiece. */
export function FountainArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.1;
  const gold = L >= 5;
  const rim = gold ? ART.gold : STONE;
  const rimDark = gold ? '#C99A2E' : STONE_DARK;
  const lowerRx =
    tw * (L <= 1 ? 0.32 : L <= 2 ? 0.38 : L <= 6 ? 0.42 : L === 7 ? 0.45 : L === 8 ? 0.54 : 0.54);
  const tiers = L <= 2 ? 1 : L <= 8 ? 2 : 3;
  const plinth = L >= 4;
  const baseY = y - (plinth ? tw * 0.04 : 0);

  const upperRx = lowerRx * 0.5;
  const upperY = baseY - tw * (L <= 3 ? 0.17 : 0.2);
  const topRx = upperRx * 0.55;
  const topY = upperY - tw * 0.17;
  const jetBaseY = tiers === 1 ? baseY : tiers === 2 ? upperY : topY;
  const jetTop = jetBaseY - tw * (L <= 1 ? 0.14 : L <= 2 ? 0.2 : 0.2);
  const arcs = L >= 7 ? (L >= 8 ? 7 : 3) : 0;

  return (
    <G>
      {L === 10 ? (
        <Glow
          x={cx}
          y={y - tw * 0.3}
          rx={tw * 0.46}
          ry={tw * 0.4}
          color={ART.crystal}
          strength={0.34}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.1}
        rx={lowerRx * 1.15}
        ry={lowerRx * 0.55}
        fill="#000"
        fillOpacity={0.2}
      />

      {/* flowers around the lower basin (level 5+) */}
      {L >= 5 ? <Flowers x={cx - lowerRx * 1.1} y={y + tw * 0.06} s={tw * 0.12} /> : null}
      {L >= 5 ? <Flowers x={cx + lowerRx * 1.12} y={y + tw * 0.08} s={tw * 0.12} /> : null}
      {L >= 6 ? <Flowers x={cx} y={y + lowerRx * 0.72} s={tw * 0.12} /> : null}

      {/* stone plinth (level 4+) */}
      {plinth ? (
        <Prism cx={cx} y={y} bw={lowerRx * 2.3} bh={tw * 0.04} c={faces('#9AA4B6')} />
      ) : null}

      <Basin x={cx} y={baseY} rx={lowerRx} rim={rim} rimDark={rimDark} depth={tw * 0.06} />

      {/* rim blocks (level 4+) */}
      {L >= 4
        ? [-0.8, -0.4, 0, 0.4, 0.8].map((t) => (
            <Rect
              key={t}
              x={cx + t * lowerRx - tw * 0.012}
              y={baseY + lowerRx * 0.5 * Math.sqrt(1 - t * t) - tw * 0.012}
              width={tw * 0.024}
              height={tw * 0.03}
              fill={L >= 5 ? '#FFE08F' : '#D6DCE8'}
            />
          ))
        : null}

      {/* scalloped ornate rim (level 7+) */}
      {L >= 7
        ? [-0.9, -0.55, -0.2, 0.2, 0.55, 0.9].map((t) => (
            <Circle
              key={t}
              cx={cx + t * lowerRx}
              cy={baseY + lowerRx * 0.5 * Math.sqrt(1 - t * t) + tw * 0.012}
              r={tw * 0.022}
              fill={ART.gold}
            />
          ))
        : null}

      {/* pedestal and upper basin */}
      {tiers >= 2 ? (
        <G>
          <Rect
            x={cx - tw * 0.03}
            y={upperY}
            width={tw * 0.06}
            height={baseY - upperY}
            fill={rimDark}
          />
          {L >= 4 ? (
            <Ellipse cx={cx} cy={(baseY + upperY) / 2} rx={tw * 0.045} ry={tw * 0.02} fill={rim} />
          ) : null}
          <Basin x={cx} y={upperY} rx={upperRx} rim={rim} rimDark={rimDark} depth={tw * 0.04} />
        </G>
      ) : (
        <Rect
          x={cx - tw * 0.025}
          y={jetTop + tw * 0.03}
          width={tw * 0.05}
          height={baseY - jetTop - tw * 0.03}
          fill={STONE_DARK}
        />
      )}

      {tiers >= 3 ? (
        <G>
          <Rect
            x={cx - tw * 0.022}
            y={topY}
            width={tw * 0.044}
            height={upperY - topY}
            fill={rimDark}
          />
          <Basin x={cx} y={topY} rx={topRx} rim={ART.gold} rimDark="#C99A2E" depth={tw * 0.03} />
        </G>
      ) : null}

      {/* central jet */}
      <Line
        x1={cx}
        y1={jetBaseY}
        x2={cx}
        y2={jetTop}
        stroke="#BFEAFF"
        strokeWidth={tw * 0.035}
        strokeLinecap="round"
      />
      <Circle cx={cx} cy={jetTop} r={tw * 0.03} fill="#E4F6FF" />
      {[-1, 1].map((d) => (
        <Circle
          key={d}
          cx={cx + d * tw * 0.05}
          cy={jetTop + tw * 0.06}
          r={tw * 0.012}
          fill="#E4F6FF"
        />
      ))}
      {L >= 4 ? (
        <G>
          <Stream x1={cx} y1={jetTop} x2={cx - upperRx * 0.8} y2={jetBaseY} lift={tw * 0.06} />
          <Stream x1={cx} y1={jetTop} x2={cx + upperRx * 0.8} y2={jetBaseY} lift={tw * 0.06} />
        </G>
      ) : null}

      {/* streams falling into the lower basin (level 7+) */}
      {arcs > 0
        ? Array.from({ length: arcs }, (_, i) => {
            const t = -1 + (2 * i) / (arcs - 1);
            return (
              <Stream
                key={i}
                x1={cx + t * upperRx * 0.7}
                y1={upperY}
                x2={cx + t * lowerRx * 0.78}
                y2={baseY + lowerRx * 0.18}
                lift={tw * 0.05}
              />
            );
          })
        : null}

      {/* statues on the rim (level 7+) */}
      {L >= 7
        ? (L >= 8 ? [-1, 1] : [1]).map((d) => (
            <G key={d}>
              <Prism
                cx={cx + d * lowerRx * 1.0}
                y={baseY + lowerRx * 0.34}
                bw={tw * 0.07}
                bh={tw * 0.05}
                c={faces('#D6DCE8')}
              />
              <Rect
                x={cx + d * lowerRx * 1.0 - tw * 0.014}
                y={baseY + lowerRx * 0.34 - tw * 0.13}
                width={tw * 0.028}
                height={tw * 0.09}
                rx={tw * 0.01}
                fill={ART.gold}
              />
              <Circle
                cx={cx + d * lowerRx * 1.0}
                cy={baseY + lowerRx * 0.34 - tw * 0.14}
                r={tw * 0.018}
                fill={ART.gold}
              />
            </G>
          ))
        : null}

      {/* two extra statues at the front of the basin (level 8+) */}
      {L >= 8
        ? [-0.62, 0.62].map((t) => (
            <G key={t}>
              <Prism
                cx={cx + t * lowerRx}
                y={baseY + lowerRx * 0.5 * Math.sqrt(1 - t * t) + tw * 0.02}
                bw={tw * 0.07}
                bh={tw * 0.05}
                c={faces('#D6DCE8')}
              />
              <Rect
                x={cx + t * lowerRx - tw * 0.014}
                y={baseY + lowerRx * 0.5 * Math.sqrt(1 - t * t) - tw * 0.11}
                width={tw * 0.028}
                height={tw * 0.09}
                rx={tw * 0.01}
                fill={ART.gold}
              />
              <Circle
                cx={cx + t * lowerRx}
                cy={baseY + lowerRx * 0.5 * Math.sqrt(1 - t * t) - tw * 0.12}
                r={tw * 0.018}
                fill={ART.gold}
              />
            </G>
          ))
        : null}

      {/* crystal accents (level 9+) and legendary centrepiece (level 10) */}
      {L >= 9 ? (
        <G>
          <Crystal
            x={cx - lowerRx * 0.86}
            y={baseY + lowerRx * 0.28}
            h={tw * 0.14}
            w={tw * 0.06}
            color={ART.crystal}
          />
          <Crystal
            x={cx + lowerRx * 0.86}
            y={baseY + lowerRx * 0.28}
            h={tw * 0.14}
            w={tw * 0.06}
            color="#B58CFF"
          />
        </G>
      ) : null}
      {L === 10 ? (
        <G>
          <Crystal x={cx} y={topY - tw * 0.02} h={tw * 0.3} w={tw * 0.11} color={ART.crystal} />
          <Circle cx={cx - tw * 0.1} cy={topY - tw * 0.2} r={tw * 0.012} fill="#FFFFFF" />
          <Circle cx={cx + tw * 0.11} cy={topY - tw * 0.12} r={tw * 0.01} fill="#FFFFFF" />
        </G>
      ) : null}

      {/* lamps (level 6+) */}
      {L >= 6 ? (
        <G>
          <Line
            x1={cx - lowerRx * 1.35}
            y1={y + tw * 0.12}
            x2={cx - lowerRx * 1.35}
            y2={y - tw * 0.04}
            stroke="#4B5470"
            strokeWidth={1.5}
          />
          <Circle cx={cx - lowerRx * 1.35} cy={y - tw * 0.05} r={tw * 0.022} fill={ART.gold} />
          <Line
            x1={cx + lowerRx * 1.35}
            y1={y + tw * 0.14}
            x2={cx + lowerRx * 1.35}
            y2={y - tw * 0.02}
            stroke="#4B5470"
            strokeWidth={1.5}
          />
          <Circle cx={cx + lowerRx * 1.35} cy={y - tw * 0.03} r={tw * 0.022} fill={ART.gold} />
        </G>
      ) : null}
    </G>
  );
}
