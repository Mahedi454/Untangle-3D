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
} from '../artKit';
import { Bush, Crystal, Glow } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 2x2 footprint. */
  tw: number;
}

const HEDGE = '#2F7D3A';

function Tower({
  x,
  y,
  tw,
  big,
  dome,
}: {
  x: number;
  y: number;
  tw: number;
  big: boolean;
  dome: boolean;
}) {
  const bw = tw * (big ? 0.2 : 0.16);
  const bh = tw * (big ? 0.5 : 0.4);
  return (
    <G>
      <Prism cx={x} y={y} bw={bw} bh={bh} c={faces(ART.warmWhite)} />
      <FaceRect
        cx={x}
        y={y}
        bw={bw}
        bh={bh}
        face="l"
        u0={0.3}
        u1={0.7}
        v0={0.3}
        v1={0.5}
        fill={ART.skyBlue}
      />
      {dome ? (
        <G>
          <Ellipse
            cx={x}
            cy={y - bh - tw * 0.02}
            rx={bw * 0.62}
            ry={bw * 0.48}
            fill={ART.gold}
            stroke="#B8860B"
            strokeWidth={1}
          />
          <Line
            x1={x}
            y1={y - bh - tw * 0.06}
            x2={x}
            y2={y - bh - tw * 0.14}
            stroke="#5B4636"
            strokeWidth={1.3}
          />
          <Circle cx={x} cy={y - bh - tw * 0.15} r={tw * 0.02} fill={ART.gold} />
        </G>
      ) : (
        <Pyramid cx={x} y={y} bw={bw * 1.16} bh={bh} rh={tw * 0.2} c={faces(ART.royalBlue)} />
      )}
    </G>
  );
}

/** Royal Mansion: 10 levels, from an elegant manor to a magnificent royal residence. */
export function RoyalMansionArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.1;
  const mainBw = tw * (L <= 2 ? 0.5 : L <= 4 ? 0.54 : 0.62);
  const mainH = tw * (L <= 2 ? 0.24 : 0.28);
  const baseH = L >= 4 ? tw * 0.05 : 0;
  const wallY = y - baseH;
  const roofRise = tw * (L <= 2 ? 0.17 : 0.2);
  const wingBw = tw * (L <= 3 ? 0.26 : 0.32);
  const wingH = tw * 0.2;
  const gold = L >= 5;

  return (
    <G>
      {L === 10 ? (
        <Glow
          x={cx}
          y={y - tw * 0.28}
          rx={tw * 0.55}
          ry={tw * 0.4}
          color={ART.gold}
          strength={0.26}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.1}
        rx={tw * 0.56}
        ry={tw * 0.21}
        fill="#000"
        fillOpacity={0.22}
      />

      {/* back wings (level 9+) */}
      {L >= 9 ? (
        <G>
          <Prism
            cx={cx - tw * 0.18}
            y={y - tw * 0.1}
            bw={tw * 0.28}
            bh={tw * 0.2}
            c={faces(ART.warmWhite)}
          />
          <Pyramid
            cx={cx - tw * 0.18}
            y={y - tw * 0.1}
            bw={tw * 0.31}
            bh={tw * 0.2}
            rh={tw * 0.12}
            c={faces(ART.royalBlue)}
          />
          <Prism
            cx={cx + tw * 0.18}
            y={y - tw * 0.1}
            bw={tw * 0.28}
            bh={tw * 0.2}
            c={faces(ART.warmWhite)}
          />
          <Pyramid
            cx={cx + tw * 0.18}
            y={y - tw * 0.1}
            bw={tw * 0.31}
            bh={tw * 0.2}
            rh={tw * 0.12}
            c={faces(ART.royalBlue)}
          />
        </G>
      ) : null}

      {/* side wings (level 3+) */}
      {L >= 3 ? (
        <G>
          {[-1, 1].map((d) => (
            <G key={d}>
              <Prism
                cx={cx + d * tw * 0.34}
                y={y + tw * 0.02}
                bw={wingBw}
                bh={wingH}
                c={faces(ART.warmWhite)}
              />
              <Pyramid
                cx={cx + d * tw * 0.34}
                y={y + tw * 0.02}
                bw={wingBw * 1.1}
                bh={wingH}
                rh={tw * 0.13}
                c={faces(ART.royalBlue)}
              />
              {L >= 4 ? (
                <G>
                  <Prism
                    cx={cx + d * tw * 0.4}
                    y={y + tw * 0.02 - wingH - tw * 0.03}
                    bw={tw * 0.06}
                    bh={tw * 0.1}
                    c={faces('#8E98B0')}
                  />
                </G>
              ) : null}
              {L >= 7 && L < 9 ? (
                <Prism
                  cx={cx + d * tw * 0.34}
                  y={y + tw * 0.02 - wingH}
                  bw={wingBw * 1.04}
                  bh={tw * 0.02}
                  c={faces(ART.gold)}
                />
              ) : null}
            </G>
          ))}
        </G>
      ) : null}

      {/* towers */}
      {L >= 7 ? (
        <G>
          <Tower x={cx - tw * 0.4} y={y - tw * 0.04} tw={tw} big={L >= 8} dome={L >= 9} />
          <Tower x={cx + tw * 0.4} y={y - tw * 0.04} tw={tw} big={L >= 8} dome={L >= 9} />
        </G>
      ) : null}

      {/* base steps and walls */}
      {baseH > 0 ? <Prism cx={cx} y={y} bw={mainBw * 1.1} bh={baseH} c={faces('#8E98A8')} /> : null}
      <Prism cx={cx} y={wallY} bw={mainBw} bh={mainH} c={faces(ART.warmWhite)} />
      <Pyramid
        cx={cx}
        y={wallY}
        bw={mainBw * 1.08}
        bh={mainH}
        rh={roofRise}
        c={faces(ART.royalBlue)}
      />

      {/* gold roof edge (level 2+) */}
      {L >= 2 ? (
        <G>
          <Line
            x1={cx - mainBw * 0.54}
            y1={wallY - mainH}
            x2={cx}
            y2={wallY - mainH + mainBw * 0.27}
            stroke={ART.gold}
            strokeWidth={2.2}
          />
          <Line
            x1={cx + mainBw * 0.54}
            y1={wallY - mainH}
            x2={cx}
            y2={wallY - mainH + mainBw * 0.27}
            stroke={ART.gold}
            strokeWidth={2.2}
          />
        </G>
      ) : null}
      {/* dormers (level 2+) */}
      {L >= 2 ? (
        <G>
          <Prism
            cx={cx - mainBw * 0.18}
            y={wallY - mainH - roofRise * 0.15}
            bw={tw * 0.07}
            bh={tw * 0.05}
            c={faces(ART.warmWhite)}
          />
          <Pyramid
            cx={cx - mainBw * 0.18}
            y={wallY - mainH - roofRise * 0.15}
            bw={tw * 0.08}
            bh={tw * 0.05}
            rh={tw * 0.05}
            c={faces(ART.royalBlue)}
          />
        </G>
      ) : null}

      {/* entrance: gold arch (level 1+), steps */}
      <FaceRect
        cx={cx}
        y={wallY}
        bw={mainBw}
        bh={mainH}
        face="r"
        u0={0.4}
        u1={0.62}
        v0={0.36}
        v1={1}
        fill="#3A2A1E"
      />
      <FaceRect
        cx={cx}
        y={wallY}
        bw={mainBw}
        bh={mainH}
        face="r"
        u0={0.37}
        u1={0.65}
        v0={0.3}
        v1={0.38}
        fill={ART.gold}
      />
      <FaceRect
        cx={cx}
        y={wallY}
        bw={mainBw}
        bh={mainH}
        face="r"
        u0={0.37}
        u1={0.4}
        v0={0.3}
        v1={1}
        fill={ART.gold}
      />
      <FaceRect
        cx={cx}
        y={wallY}
        bw={mainBw}
        bh={mainH}
        face="r"
        u0={0.62}
        u1={0.65}
        v0={0.3}
        v1={1}
        fill={ART.gold}
      />
      <FaceRect
        cx={cx}
        y={wallY}
        bw={mainBw}
        bh={mainH}
        face="l"
        u0={0.18}
        u1={0.4}
        v0={0.3}
        v1={0.62}
        fill={ART.skyBlue}
      />
      <FaceRect
        cx={cx}
        y={wallY}
        bw={mainBw}
        bh={mainH}
        face="l"
        u0={0.6}
        u1={0.82}
        v0={0.3}
        v1={0.62}
        fill={ART.skyBlue}
      />

      {/* columns and balcony (level 5+) */}
      {L >= 5
        ? [0.12, 0.28, 0.72, 0.88].map((u) => {
            const a = onFace(cx, wallY, mainBw, mainH, 'r', u, 0.08);
            const b = onFace(cx, wallY, mainBw, mainH, 'r', u, 1);
            return (
              <Line
                key={u}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1]}
                stroke="#FFFFFF"
                strokeWidth={3.2}
              />
            );
          })
        : null}
      {L >= 5 ? (
        <Line
          x1={onFace(cx, wallY, mainBw, mainH, 'r', 0.04, 0.58)[0]}
          y1={onFace(cx, wallY, mainBw, mainH, 'r', 0.04, 0.58)[1]}
          x2={onFace(cx, wallY, mainBw, mainH, 'r', 0.96, 0.58)[0]}
          y2={onFace(cx, wallY, mainBw, mainH, 'r', 0.96, 0.58)[1]}
          stroke={ART.gold}
          strokeWidth={2.2}
        />
      ) : null}

      {/* pediment (level 6+) */}
      {L >= 6 ? (
        <Polygon
          points={P([
            onFace(cx, wallY, mainBw, mainH, 'r', 0.06, 0.04),
            onFace(cx, wallY, mainBw, mainH, 'r', 0.94, 0.04),
            [
              onFace(cx, wallY, mainBw, mainH, 'r', 0.5, 0.04)[0],
              onFace(cx, wallY, mainBw, mainH, 'r', 0.5, 0.04)[1] - tw * 0.1,
            ],
          ])}
          fill={gold ? ART.gold : '#EDE3C8'}
          stroke="#B8860B"
          strokeWidth={1}
        />
      ) : null}

      {/* royal garden (level 7+) */}
      {L >= 7 ? (
        <G>
          <Bush x={cx - tw * 0.22} y={y + tw * 0.3} r={tw * 0.06} color={HEDGE} />
          <Bush x={cx + tw * 0.22} y={y + tw * 0.32} r={tw * 0.06} color={HEDGE} />
          <Bush x={cx - tw * 0.34} y={y + tw * 0.24} r={tw * 0.05} color={HEDGE} />
          <Bush x={cx + tw * 0.34} y={y + tw * 0.26} r={tw * 0.05} color={HEDGE} />
        </G>
      ) : null}
      {L >= 8 ? (
        <G>
          <Ellipse cx={cx} cy={y + tw * 0.33} rx={tw * 0.09} ry={tw * 0.04} fill="#D9D3C5" />
          <Ellipse cx={cx} cy={y + tw * 0.325} rx={tw * 0.065} ry={tw * 0.028} fill={ART.skyBlue} />
          <Line
            x1={cx}
            y1={y + tw * 0.32}
            x2={cx}
            y2={y + tw * 0.27}
            stroke={ART.skyBlue}
            strokeWidth={1.6}
          />
        </G>
      ) : null}

      {/* flags and banners */}
      {L >= 8 && L < 10 ? <Flag x={cx} y={wallY - mainH - roofRise} size={tw * 0.2} /> : null}
      {L === 10 ? (
        <G>
          <Line
            x1={cx}
            y1={wallY - mainH - roofRise}
            x2={cx}
            y2={wallY - mainH - roofRise - tw * 0.12}
            stroke="#5B4636"
            strokeWidth={1.4}
          />
          <Crystal
            x={cx}
            y={wallY - mainH - roofRise - tw * 0.11}
            h={tw * 0.18}
            w={tw * 0.08}
            color={ART.crystal}
          />
          {[-0.4, 0.4].map((dx) => (
            <Polygon
              key={dx}
              points={P([
                [cx + tw * dx - tw * 0.03, y - tw * 0.04 - tw * 0.38],
                [cx + tw * dx + tw * 0.03, y - tw * 0.04 - tw * 0.38],
                [cx + tw * dx + tw * 0.03, y - tw * 0.04 - tw * 0.2],
                [cx + tw * dx, y - tw * 0.04 - tw * 0.24],
                [cx + tw * dx - tw * 0.03, y - tw * 0.04 - tw * 0.2],
              ])}
              fill={ART.royalBlue}
              stroke={ART.gold}
              strokeWidth={1}
            />
          ))}
        </G>
      ) : null}
    </G>
  );
}
