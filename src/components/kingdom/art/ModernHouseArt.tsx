import {
  ART,
  Circle,
  Ellipse,
  FaceRect,
  G,
  Line,
  Polygon,
  Prism,
  faces,
  onFace,
  P,
} from '../artKit';
import { Bush, Glow, Tree } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 1x1 footprint. */
  tw: number;
}

const SLAB = '#4B5160';
const GLASS = '#7FD3FF';

/** Modern House: 10 levels, from a compact modern home to a grand luxury villa. */
export function ModernHouseArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.06;
  const two = L >= 5;
  const bw = tw * (L <= 1 ? 0.42 : L <= 2 ? 0.46 : L <= 4 ? 0.52 : 0.56);
  const bh = tw * (L <= 2 ? 0.2 : L <= 4 ? 0.24 : 0.2);
  const wall = L >= 9 ? ART.warmWhite : '#F2EEE6';
  const stoneBase = L >= 4;
  const baseH = stoneBase ? tw * 0.05 : 0;
  const gy = y - baseH;
  const upBw = bw * 0.78;
  const upBh = tw * 0.17;
  const gold = L >= 9;
  const atriumH = L === 10 ? tw * 0.34 : tw * 0.22;

  const glass = (
    cxx: number,
    yy: number,
    bww: number,
    bhh: number,
    face: 'l' | 'r',
    u0: number,
    u1: number,
    v0: number,
    v1: number,
  ) => (
    <G>
      <FaceRect
        cx={cxx}
        y={yy}
        bw={bww}
        bh={bhh}
        face={face}
        u0={u0}
        u1={u1}
        v0={v0}
        v1={v1}
        fill={GLASS}
      />
      <Line
        x1={onFace(cxx, yy, bww, bhh, face, u0 + (u1 - u0) * 0.25, v0)[0]}
        y1={onFace(cxx, yy, bww, bhh, face, u0 + (u1 - u0) * 0.25, v0)[1]}
        x2={onFace(cxx, yy, bww, bhh, face, u0 + (u1 - u0) * 0.25, v1)[0]}
        y2={onFace(cxx, yy, bww, bhh, face, u0 + (u1 - u0) * 0.25, v1)[1]}
        stroke="#FFFFFF"
        strokeOpacity={0.7}
        strokeWidth={1.4}
      />
    </G>
  );

  return (
    <G>
      {L === 10 ? (
        <Glow
          x={cx}
          y={y - tw * 0.16}
          rx={tw * 0.5}
          ry={tw * 0.3}
          color={ART.gold}
          strength={0.16}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.08}
        rx={tw * 0.54}
        ry={tw * 0.2}
        fill="#000"
        fillOpacity={0.2}
      />

      {/* landscaping behind */}
      {L >= 9 ? <Tree x={cx - tw * 0.34} y={y + tw * 0.02} s={tw * 0.7} /> : null}

      {/* garage-like side structure (level 7+) */}
      {L >= 7 ? (
        <G>
          <Prism
            cx={cx - tw * 0.36}
            y={y + tw * 0.03}
            bw={tw * 0.3}
            bh={tw * 0.13}
            c={faces('#E8E2D6')}
          />
          <Prism
            cx={cx - tw * 0.36}
            y={y + tw * 0.03 - tw * 0.13}
            bw={tw * 0.33}
            bh={tw * 0.025}
            c={faces(SLAB)}
          />
          <FaceRect
            cx={cx - tw * 0.36}
            y={y + tw * 0.03}
            bw={tw * 0.3}
            bh={tw * 0.13}
            face="r"
            u0={0.18}
            u1={0.82}
            v0={0.28}
            v1={1}
            fill="#6B7385"
          />
          {[0.38, 0.55, 0.72].map((v) => (
            <Line
              key={v}
              x1={onFace(cx - tw * 0.36, y + tw * 0.03, tw * 0.3, tw * 0.13, 'r', 0.18, v)[0]}
              y1={onFace(cx - tw * 0.36, y + tw * 0.03, tw * 0.3, tw * 0.13, 'r', 0.18, v)[1]}
              x2={onFace(cx - tw * 0.36, y + tw * 0.03, tw * 0.3, tw * 0.13, 'r', 0.82, v)[0]}
              y2={onFace(cx - tw * 0.36, y + tw * 0.03, tw * 0.3, tw * 0.13, 'r', 0.82, v)[1]}
              stroke="#4B5160"
              strokeWidth={1}
            />
          ))}
        </G>
      ) : null}

      {/* glass atrium (level 9+) */}
      {L >= 9 ? (
        <G>
          <Prism
            cx={cx + tw * 0.36}
            y={y + tw * 0.03}
            bw={tw * 0.26}
            bh={atriumH}
            c={faces(GLASS)}
          />
          <Prism
            cx={cx + tw * 0.36}
            y={y + tw * 0.03 - atriumH}
            bw={tw * 0.29}
            bh={tw * 0.025}
            c={faces(gold ? ART.gold : SLAB)}
          />
        </G>
      ) : null}

      {/* stone base */}
      {stoneBase ? <Prism cx={cx} y={y} bw={bw * 1.1} bh={baseH} c={faces('#8E98A8')} /> : null}

      {/* ground floor */}
      <Prism cx={cx} y={gy} bw={bw} bh={bh} c={faces(wall)} />
      {/* flat roof slab */}
      {!two ? (
        <Prism
          cx={cx}
          y={gy - bh}
          bw={bw * 1.1}
          bh={tw * 0.025}
          c={faces(gold ? ART.gold : SLAB)}
        />
      ) : null}
      {/* wood accent strip (level 2+) */}
      {L >= 2 ? (
        <FaceRect
          cx={cx}
          y={gy}
          bw={bw}
          bh={bh}
          face="r"
          u0={0}
          u1={0.3}
          v0={0}
          v1={1}
          fill={ART.wood}
        />
      ) : null}

      {/* first floor box (level 5+) */}
      {two ? (
        <G>
          <Prism
            cx={cx - tw * 0.04}
            y={gy - bh}
            bw={upBw}
            bh={upBh}
            c={faces(L >= 9 ? ART.warmWhite : '#E8E2D6')}
          />
          <Prism
            cx={cx - tw * 0.04}
            y={gy - bh - upBh}
            bw={upBw * 1.1}
            bh={tw * 0.025}
            c={faces(gold ? ART.gold : SLAB)}
          />
        </G>
      ) : null}

      {/* windows and glass */}
      {glass(cx, gy, bw, bh, 'l', 0.12, 0.88, 0.22, 0.78)}
      {L >= 3 ? glass(cx, gy, bw, bh, 'r', 0.4, 0.92, 0.22, 0.62) : null}
      {L === 1 || L === 2 ? (
        <FaceRect
          cx={cx}
          y={gy}
          bw={bw}
          bh={bh}
          face="r"
          u0={0.45}
          u1={0.62}
          v0={0.4}
          v1={1}
          fill="#3A3F4E"
        />
      ) : (
        <FaceRect
          cx={cx}
          y={gy}
          bw={bw}
          bh={bh}
          face="r"
          u0={0.34}
          u1={0.46}
          v0={0.4}
          v1={1}
          fill={gold ? ART.gold : '#3A3F4E'}
        />
      )}
      {two ? glass(cx - tw * 0.04, gy - bh, upBw, upBh, 'l', 0.12, 0.88, 0.2, 0.78) : null}

      {/* balcony deck with glass rail (level 3-4, single storey) */}
      {L >= 3 && !two ? (
        <G>
          <Prism
            cx={cx + tw * 0.24}
            y={gy - bh * 0.18 + tw * 0.1}
            bw={tw * 0.26}
            bh={tw * 0.03}
            c={faces('#D9D3C5')}
          />
          <Line
            x1={cx + tw * 0.11}
            y1={gy - bh * 0.18 + tw * 0.1 - tw * 0.03}
            x2={cx + tw * 0.24}
            y2={gy - bh * 0.18 + tw * 0.1 + tw * 0.035}
            stroke={GLASS}
            strokeWidth={2}
          />
          <Line
            x1={cx + tw * 0.24}
            y1={gy - bh * 0.18 + tw * 0.1 + tw * 0.035}
            x2={cx + tw * 0.37}
            y2={gy - bh * 0.18 + tw * 0.1 - tw * 0.03}
            stroke={GLASS}
            strokeWidth={2}
          />
          <Line
            x1={cx + tw * 0.11}
            y1={gy - bh * 0.18 + tw * 0.1 - tw * 0.06}
            x2={cx + tw * 0.24}
            y2={gy - bh * 0.18 + tw * 0.1 + tw * 0.005}
            stroke={GLASS}
            strokeWidth={1.2}
          />
          <Line
            x1={cx + tw * 0.24}
            y1={gy - bh * 0.18 + tw * 0.1 + tw * 0.005}
            x2={cx + tw * 0.37}
            y2={gy - bh * 0.18 + tw * 0.1 - tw * 0.06}
            stroke={GLASS}
            strokeWidth={1.2}
          />
        </G>
      ) : null}
      {L >= 6 ? (
        <G>
          {[0.15, 0.4, 0.65, 0.9].map((u) => (
            <Line
              key={u}
              x1={onFace(cx - tw * 0.04, gy - bh - upBh, upBw * 1.1, tw * 0.025, 'r', u, 0)[0]}
              y1={
                onFace(cx - tw * 0.04, gy - bh - upBh, upBw * 1.1, tw * 0.025, 'r', u, 0)[1] -
                tw * 0.045
              }
              x2={onFace(cx - tw * 0.04, gy - bh - upBh, upBw * 1.1, tw * 0.025, 'r', u, 0)[0]}
              y2={onFace(cx - tw * 0.04, gy - bh - upBh, upBw * 1.1, tw * 0.025, 'r', u, 0)[1]}
              stroke={GLASS}
              strokeWidth={1.4}
            />
          ))}
        </G>
      ) : null}

      {/* rooftop pergola (level 8+) */}
      {L >= 8 ? (
        <G>
          {[-0.12, 0.12].map((dx) => (
            <Line
              key={dx}
              x1={cx - tw * 0.04 + tw * dx}
              y1={gy - bh - upBh - tw * 0.02 + Math.abs(dx) * 0}
              x2={cx - tw * 0.04 + tw * dx}
              y2={gy - bh - upBh - tw * 0.14}
              stroke={ART.wood}
              strokeWidth={tw * 0.02}
            />
          ))}
          <Line
            x1={cx - tw * 0.18}
            y1={gy - bh - upBh - tw * 0.14}
            x2={cx + tw * 0.1}
            y2={gy - bh - upBh - tw * 0.14}
            stroke={ART.wood}
            strokeWidth={tw * 0.03}
          />
        </G>
      ) : null}

      {/* pool (level 8+) */}
      {L >= 8 ? (
        <G>
          <Polygon
            points={P([
              [cx - tw * 0.02, y + tw * 0.14],
              [cx + tw * 0.2, y + tw * 0.25],
              [cx - tw * 0.02, y + tw * 0.36],
              [cx - tw * 0.24, y + tw * 0.25],
            ])}
            fill="#E8E2D6"
          />
          <Polygon
            points={P([
              [cx - tw * 0.02, y + tw * 0.17],
              [cx + tw * 0.16, y + tw * 0.25],
              [cx - tw * 0.02, y + tw * 0.33],
              [cx - tw * 0.2, y + tw * 0.25],
            ])}
            fill={ART.skyBlue}
          />
        </G>
      ) : null}

      {/* legendary details (level 10): glass dome over the atrium and a gold entrance gate */}
      {L === 10 ? (
        <G>
          <Ellipse
            cx={cx + tw * 0.36}
            cy={y + tw * 0.03 - atriumH - tw * 0.04}
            rx={tw * 0.11}
            ry={tw * 0.085}
            fill={ART.crystal}
            fillOpacity={0.85}
            stroke={ART.gold}
            strokeWidth={1.6}
          />
          <Line
            x1={cx + tw * 0.36}
            y1={y + tw * 0.03 - atriumH - tw * 0.125}
            x2={cx + tw * 0.36}
            y2={y + tw * 0.03 - atriumH - tw * 0.18}
            stroke={ART.gold}
            strokeWidth={1.4}
          />
          <Line
            x1={cx - tw * 0.1}
            y1={y + tw * 0.42}
            x2={cx - tw * 0.1}
            y2={y + tw * 0.3}
            stroke={ART.gold}
            strokeWidth={tw * 0.025}
          />
          <Line
            x1={cx + tw * 0.1}
            y1={y + tw * 0.42}
            x2={cx + tw * 0.1}
            y2={y + tw * 0.3}
            stroke={ART.gold}
            strokeWidth={tw * 0.025}
          />
          <Line
            x1={cx - tw * 0.1}
            y1={y + tw * 0.3}
            x2={cx + tw * 0.1}
            y2={y + tw * 0.3}
            stroke={ART.gold}
            strokeWidth={tw * 0.025}
          />
        </G>
      ) : null}

      {/* landscaped entrance (level 5+) */}
      {L >= 5 ? <Bush x={cx + tw * 0.34} y={y + tw * 0.2} r={tw * 0.07} /> : null}
      {L >= 5 ? <Bush x={cx - tw * 0.3} y={y + tw * 0.22} r={tw * 0.06} /> : null}
      {L === 9 ? <Tree x={cx + tw * 0.46} y={y + tw * 0.16} s={tw * 0.55} /> : null}

      {/* lights (level 7+) */}
      {L >= 7 ? (
        <G>
          <Line
            x1={cx + tw * 0.2}
            y1={y + tw * 0.34}
            x2={cx + tw * 0.2}
            y2={y + tw * 0.24}
            stroke="#4B5470"
            strokeWidth={1.4}
          />
          <Circle
            cx={cx + tw * 0.2}
            cy={y + tw * 0.23}
            r={tw * 0.025}
            fill={L >= 9 ? ART.gold : ART.crystal}
          />
          <Line
            x1={cx - tw * 0.26}
            y1={y + tw * 0.32}
            x2={cx - tw * 0.26}
            y2={y + tw * 0.22}
            stroke="#4B5470"
            strokeWidth={1.4}
          />
          <Circle
            cx={cx - tw * 0.26}
            cy={y + tw * 0.21}
            r={tw * 0.025}
            fill={L >= 9 ? ART.gold : ART.crystal}
          />
        </G>
      ) : null}
    </G>
  );
}
