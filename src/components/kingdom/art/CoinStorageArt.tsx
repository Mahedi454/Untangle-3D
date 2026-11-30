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
  P,
  type Pt,
} from '../artKit';
import { Coin, Crystal, Glow } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 2x2 footprint. */
  tw: number;
}

function onFace(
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

/** Coin Storage: 10 levels, from a wooden coin shed to a legendary golden vault. */
export function CoinStorageArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.1;
  const wallBw = tw * (L >= 6 ? 0.66 : L >= 3 ? 0.58 : 0.5);
  const wallH = tw * (L >= 6 ? 0.34 : L >= 3 ? 0.28 : 0.22);
  const wall = L >= 10 ? ART.gold : L >= 6 ? ART.warmWhite : L >= 3 ? ART.stone : ART.wood;
  const roof = L >= 10 ? '#FFD76E' : L >= 5 ? ART.gold : L >= 3 ? '#B5523B' : '#7A4A2A';
  const roofRise = tw * (L >= 6 ? 0.2 : 0.16);
  const baseH = L >= 3 ? tw * 0.05 : 0;
  const wallY = y - baseH;
  const doorGold = L >= 7;

  return (
    <G>
      {L === 10 ? (
        <Glow
          x={cx}
          y={y - tw * 0.2}
          rx={tw * 0.52}
          ry={tw * 0.38}
          color={ART.gold}
          strength={0.3}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.08}
        rx={tw * 0.54}
        ry={tw * 0.2}
        fill="#000"
        fillOpacity={0.22}
      />

      {/* side chambers (level 8+) */}
      {L >= 8 ? (
        <G>
          <Prism
            cx={cx - tw * 0.33}
            y={y + tw * 0.02}
            bw={tw * 0.26}
            bh={tw * 0.2}
            c={faces(ART.warmWhite)}
          />
          <Pyramid
            cx={cx - tw * 0.33}
            y={y + tw * 0.02}
            bw={tw * 0.29}
            bh={tw * 0.2}
            rh={tw * 0.1}
            c={faces(ART.gold)}
          />
          <Prism
            cx={cx + tw * 0.33}
            y={y + tw * 0.02}
            bw={tw * 0.26}
            bh={tw * 0.2}
            c={faces(ART.warmWhite)}
          />
          <Pyramid
            cx={cx + tw * 0.33}
            y={y + tw * 0.02}
            bw={tw * 0.29}
            bh={tw * 0.2}
            rh={tw * 0.1}
            c={faces(ART.gold)}
          />
        </G>
      ) : null}

      {baseH > 0 ? (
        <Prism
          cx={cx}
          y={y}
          bw={wallBw * 1.1}
          bh={baseH}
          c={faces(L >= 9 ? ART.warmWhite : '#7E8797')}
        />
      ) : null}
      <Prism cx={cx} y={wallY} bw={wallBw} bh={wallH} c={faces(wall)} />
      <Pyramid
        cx={cx}
        y={wallY}
        bw={wallBw * 1.07}
        bh={wallH}
        rh={tw * 0 + roofRise}
        c={faces(roof)}
      />

      {/* blue vault band (level 7) */}
      {L >= 7 && L < 10 ? (
        <FaceRect
          cx={cx}
          y={wallY}
          bw={wallBw}
          bh={wallH}
          face="l"
          u0={0}
          u1={1}
          v0={0.06}
          v1={0.18}
          fill={ART.royalBlue}
        />
      ) : null}

      {/* door: plain plank door, then a round steel vault door */}
      {L < 4 ? (
        <FaceRect
          cx={cx}
          y={wallY}
          bw={wallBw}
          bh={wallH}
          face="r"
          u0={0.38}
          u1={0.62}
          v0={0.45}
          v1={1}
          fill="#4A2F18"
        />
      ) : (
        <G>
          <Circle
            cx={onFace(cx, wallY, wallBw, wallH, 'r', 0.5, 0.58)[0]}
            cy={onFace(cx, wallY, wallBw, wallH, 'r', 0.5, 0.58)[1]}
            r={tw * 0.075}
            fill={doorGold ? ART.gold : '#A5AEC2'}
            stroke={doorGold ? '#B8860B' : '#5E6678'}
            strokeWidth={2}
          />
          <Circle
            cx={onFace(cx, wallY, wallBw, wallH, 'r', 0.5, 0.58)[0]}
            cy={onFace(cx, wallY, wallBw, wallH, 'r', 0.5, 0.58)[1]}
            r={tw * 0.035}
            fill={doorGold ? '#B8860B' : '#5E6678'}
          />
          {[0, 1, 2, 3].map((i) => {
            const a = (i * Math.PI) / 2 + Math.PI / 4;
            const px = onFace(cx, wallY, wallBw, wallH, 'r', 0.5, 0.58)[0];
            const py = onFace(cx, wallY, wallBw, wallH, 'r', 0.5, 0.58)[1];
            return (
              <Circle
                key={i}
                cx={px + Math.cos(a) * tw * 0.055}
                cy={py + Math.sin(a) * tw * 0.055}
                r={tw * 0.008}
                fill="#2B2A3A"
              />
            );
          })}
        </G>
      )}

      {/* coin emblem on the left face (level 2+) */}
      {L >= 2 ? (
        <Coin
          x={onFace(cx, wallY, wallBw, wallH, 'l', 0.5, 0.45)[0]}
          y={onFace(cx, wallY, wallBw, wallH, 'l', 0.5, 0.45)[1]}
          r={tw * (L >= 6 ? 0.055 : 0.045)}
        />
      ) : null}

      {/* columns (level 6+) */}
      {L >= 6
        ? [0.14, 0.3, 0.7, 0.86].map((u) => {
            const a = onFace(cx, wallY, wallBw, wallH, 'r', u, 0.06);
            const b = onFace(cx, wallY, wallBw, wallH, 'r', u, 1);
            return (
              <Line
                key={u}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1]}
                stroke={L >= 10 ? '#FFF1C9' : '#FFFFFF'}
                strokeWidth={3}
              />
            );
          })
        : null}

      {/* palace dome (level 9+) */}
      {L >= 9 ? (
        <G>
          <Ellipse
            cx={cx}
            cy={wallY - wallH - roofRise * 0.55}
            rx={tw * 0.13}
            ry={tw * 0.1}
            fill={ART.gold}
            stroke="#B8860B"
            strokeWidth={1.2}
          />
          <Line
            x1={cx}
            y1={wallY - wallH - roofRise * 0.55 - tw * 0.1}
            x2={cx}
            y2={wallY - wallH - roofRise * 0.55 - tw * 0.2}
            stroke="#5B4636"
            strokeWidth={1.4}
          />
          <Circle
            cx={cx}
            cy={wallY - wallH - roofRise * 0.55 - tw * 0.21}
            r={tw * 0.025}
            fill={ART.gold}
          />
        </G>
      ) : null}

      {/* flags */}
      {L >= 7 && L < 9 ? <Flag x={cx} y={wallY - wallH - roofRise} size={tw * 0.18} /> : null}

      {/* coin heaps beside the door (level 5+) */}
      {L >= 5 ? (
        <G>
          <Coin x={cx + tw * 0.3} y={y + tw * 0.2} r={tw * 0.04} />
          <Coin x={cx + tw * 0.36} y={y + tw * 0.17} r={tw * 0.035} />
          <Coin x={cx + tw * 0.24} y={y + tw * 0.24} r={tw * 0.032} />
        </G>
      ) : null}

      {/* legendary crystal on top */}
      {L === 10 ? (
        <G>
          <Crystal
            x={cx}
            y={wallY - wallH - roofRise - tw * 0.2}
            h={tw * 0.2}
            w={tw * 0.09}
            color={ART.crystal}
          />
          <Polygon
            points={P([
              [cx - tw * 0.24, y + tw * 0.2],
              [cx - tw * 0.2, y + tw * 0.16],
              [cx - tw * 0.16, y + tw * 0.2],
              [cx - tw * 0.2, y + tw * 0.24],
            ])}
            fill={ART.gold}
          />
        </G>
      ) : null}
    </G>
  );
}
