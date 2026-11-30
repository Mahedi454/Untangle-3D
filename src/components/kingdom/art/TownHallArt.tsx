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

interface Props {
  /** 1..10 */
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 2x2 footprint. */
  tw: number;
}

interface Spec {
  wall: string;
  wallW: number;
  wallH: number;
  base: number;
  roof: string;
  roofH: number;
  roofGold: boolean;
}

/** One row per level: the building keeps its identity but gains real architecture each time. */
function specFor(level: number): Spec {
  const rows: Spec[] = [
    {
      wall: ART.wood,
      wallW: 0.46,
      wallH: 0.2,
      base: 0,
      roof: '#C9A25A',
      roofH: 0.15,
      roofGold: false,
    },
    {
      wall: ART.wood,
      wallW: 0.58,
      wallH: 0.23,
      base: 0.06,
      roof: '#7A4A2A',
      roofH: 0.17,
      roofGold: false,
    },
    {
      wall: ART.warmWhite,
      wallW: 0.62,
      wallH: 0.25,
      base: 0.06,
      roof: ART.royalBlue,
      roofH: 0.2,
      roofGold: false,
    },
    {
      wall: ART.stone,
      wallW: 0.7,
      wallH: 0.3,
      base: 0.07,
      roof: ART.royalBlue,
      roofH: 0.21,
      roofGold: false,
    },
    {
      wall: ART.stone,
      wallW: 0.7,
      wallH: 0.3,
      base: 0.07,
      roof: ART.royalBlue,
      roofH: 0.21,
      roofGold: false,
    },
    {
      wall: ART.stone,
      wallW: 0.72,
      wallH: 0.31,
      base: 0.07,
      roof: ART.royalBlue,
      roofH: 0.22,
      roofGold: true,
    },
    {
      wall: ART.warmWhite,
      wallW: 0.7,
      wallH: 0.31,
      base: 0.07,
      roof: ART.royalBlue,
      roofH: 0.22,
      roofGold: true,
    },
    {
      wall: ART.warmWhite,
      wallW: 0.7,
      wallH: 0.32,
      base: 0.07,
      roof: ART.royalBlue,
      roofH: 0.22,
      roofGold: true,
    },
    {
      wall: ART.warmWhite,
      wallW: 0.84,
      wallH: 0.36,
      base: 0.08,
      roof: ART.royalBlue,
      roofH: 0.24,
      roofGold: true,
    },
    {
      wall: ART.warmWhite,
      wallW: 0.86,
      wallH: 0.38,
      base: 0.09,
      roof: ART.gold,
      roofH: 0.26,
      roofGold: true,
    },
  ];
  return rows[Math.min(10, Math.max(1, level)) - 1];
}

/** A point on a prism face (u 0..1 across, v 0..1 down), matching FaceRect's geometry. */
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

function SideTower({
  cx,
  y,
  tw,
  gold,
  banner,
}: {
  cx: number;
  y: number;
  tw: number;
  gold: boolean;
  banner: boolean;
}) {
  const bw = tw * 0.17;
  const bh = tw * 0.4;
  return (
    <G>
      <Prism cx={cx} y={y} bw={bw} bh={bh} c={faces(ART.warmWhite)} />
      <Pyramid
        cx={cx}
        y={y}
        bw={bw * 1.14}
        bh={bh}
        rh={tw * 0.17}
        c={faces(gold ? ART.gold : ART.royalBlue)}
      />
      {banner ? (
        <G>
          <Line
            x1={cx}
            y1={y - bh - tw * 0.17}
            x2={cx}
            y2={y - bh - tw * 0.3}
            stroke="#5B4636"
            strokeWidth={1.5}
          />
          <Polygon
            points={P([
              [cx, y - bh - tw * 0.3],
              [cx + tw * 0.07, y - bh - tw * 0.27],
              [cx, y - bh - tw * 0.24],
            ])}
            fill={ART.royalPurple}
          />
        </G>
      ) : null}
    </G>
  );
}

/** Town Hall: 10 levels, wooden hut to a legendary golden hall with a crystal crown. */
export function TownHallArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const s = specFor(L);
  const y = cy + tw * 0.1;
  const baseH = tw * s.base;
  const wallBw = tw * s.wallW;
  const wallH = tw * s.wallH;
  const wallY = y - baseH;
  const towerBw = tw * 0.25;
  const towerH = tw * (L >= 9 ? 0.62 : 0.52);
  const towerY = y - tw * 0.04;
  const hasTower = L >= 5;
  const topY = towerY - towerH; // top of the central tower walls
  const roofRise = tw * 0.19;

  return (
    <G>
      {L === 10 ? (
        <Ellipse
          cx={cx}
          cy={y - tw * 0.3}
          rx={tw * 0.42}
          ry={tw * 0.34}
          fill={ART.crystal}
          fillOpacity={0.22}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.08}
        rx={tw * 0.52}
        ry={tw * 0.2}
        fill="#000"
        fillOpacity={0.22}
      />

      {/* royal side towers (level 7+) */}
      {L >= 7 ? (
        <>
          <SideTower cx={cx - tw * 0.34} y={y - tw * 0.02} tw={tw} gold={L >= 10} banner={L >= 8} />
          <SideTower cx={cx + tw * 0.34} y={y - tw * 0.02} tw={tw} gold={L >= 10} banner={L >= 8} />
        </>
      ) : null}

      {/* stone base / steps */}
      {s.base > 0 ? (
        <Prism
          cx={cx}
          y={y}
          bw={wallBw * 1.1}
          bh={baseH}
          c={faces(L >= 9 ? ART.warmWhite : ART.stone)}
        />
      ) : null}

      {/* main hall */}
      <Prism cx={cx} y={wallY} bw={wallBw} bh={wallH} c={faces(s.wall)} />
      <Pyramid
        cx={cx}
        y={wallY}
        bw={wallBw * 1.06}
        bh={wallH}
        rh={tw * s.roofH}
        c={faces(s.roof)}
      />

      {/* gold roof edge (level 6+) */}
      {s.roofGold ? (
        <G>
          <Line
            x1={cx - wallBw * 0.53}
            y1={wallY - wallH}
            x2={cx}
            y2={wallY - wallH + wallBw * 0.265}
            stroke={ART.gold}
            strokeWidth={2.4}
          />
          <Line
            x1={cx + wallBw * 0.53}
            y1={wallY - wallH}
            x2={cx}
            y2={wallY - wallH + wallBw * 0.265}
            stroke={ART.gold}
            strokeWidth={2.4}
          />
        </G>
      ) : null}

      {/* door and windows */}
      <FaceRect
        cx={cx}
        y={wallY}
        bw={wallBw}
        bh={wallH}
        face="r"
        u0={0.4}
        u1={0.62}
        v0={0.45}
        v1={1}
        fill={L >= 3 ? '#5B3A1E' : '#4A2F18'}
      />
      {L >= 3 ? (
        <>
          <FaceRect
            cx={cx}
            y={wallY}
            bw={wallBw}
            bh={wallH}
            face="l"
            u0={0.2}
            u1={0.4}
            v0={0.32}
            v1={0.62}
            fill={ART.skyBlue}
          />
          {L >= 4 ? (
            <FaceRect
              cx={cx}
              y={wallY}
              bw={wallBw}
              bh={wallH}
              face="l"
              u0={0.6}
              u1={0.8}
              v0={0.32}
              v1={0.62}
              fill={ART.skyBlue}
            />
          ) : null}
          {L >= 4 ? (
            <FaceRect
              cx={cx}
              y={wallY}
              bw={wallBw}
              bh={wallH}
              face="r"
              u0={0.12}
              u1={0.28}
              v0={0.32}
              v1={0.6}
              fill={ART.skyBlue}
            />
          ) : null}
        </>
      ) : null}

      {/* balcony rails (level 8+) */}
      {L >= 8
        ? [0, 1, 2, 3, 4].map((i) => {
            const u = 0.1 + i * 0.2;
            const a = onFace(cx, wallY, wallBw, wallH, 'r', u, 0.68);
            const b = onFace(cx, wallY, wallBw, wallH, 'r', u, 0.9);
            return (
              <Line
                key={i}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1]}
                stroke={ART.gold}
                strokeWidth={1.6}
              />
            );
          })
        : null}
      {L >= 8 ? (
        <Line
          x1={onFace(cx, wallY, wallBw, wallH, 'r', 0.05, 0.68)[0]}
          y1={onFace(cx, wallY, wallBw, wallH, 'r', 0.05, 0.68)[1]}
          x2={onFace(cx, wallY, wallBw, wallH, 'r', 0.95, 0.68)[0]}
          y2={onFace(cx, wallY, wallBw, wallH, 'r', 0.95, 0.68)[1]}
          stroke={ART.gold}
          strokeWidth={2}
        />
      ) : null}

      {/* palace columns (level 9+) */}
      {L >= 9
        ? [0.16, 0.34, 0.66, 0.84].map((u) => {
            const a = onFace(cx, wallY, wallBw, wallH, 'r', u, 0.08);
            const b = onFace(cx, wallY, wallBw, wallH, 'r', u, 1);
            return (
              <Line
                key={u}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1] + baseH * 0.2}
                stroke="#FFFFFF"
                strokeWidth={3.2}
              />
            );
          })
        : null}

      {/* central tower (level 5+) */}
      {hasTower ? (
        <G>
          <Prism
            cx={cx}
            y={towerY}
            bw={towerBw}
            bh={towerH}
            c={faces(L >= 7 ? ART.warmWhite : ART.stone)}
          />
          {L >= 8 ? (
            <G>
              <Circle
                cx={onFace(cx, towerY, towerBw, towerH, 'l', 0.5, 0.3)[0]}
                cy={onFace(cx, towerY, towerBw, towerH, 'l', 0.5, 0.3)[1]}
                r={tw * 0.05}
                fill="#FFFFFF"
                stroke={ART.gold}
                strokeWidth={1.6}
              />
              <Line
                x1={onFace(cx, towerY, towerBw, towerH, 'l', 0.5, 0.3)[0]}
                y1={onFace(cx, towerY, towerBw, towerH, 'l', 0.5, 0.3)[1]}
                x2={onFace(cx, towerY, towerBw, towerH, 'l', 0.5, 0.3)[0]}
                y2={onFace(cx, towerY, towerBw, towerH, 'l', 0.5, 0.3)[1] - tw * 0.035}
                stroke="#2B2A3A"
                strokeWidth={1.4}
              />
              <Line
                x1={onFace(cx, towerY, towerBw, towerH, 'l', 0.5, 0.3)[0]}
                y1={onFace(cx, towerY, towerBw, towerH, 'l', 0.5, 0.3)[1]}
                x2={onFace(cx, towerY, towerBw, towerH, 'l', 0.5, 0.3)[0] + tw * 0.025}
                y2={onFace(cx, towerY, towerBw, towerH, 'l', 0.5, 0.3)[1]}
                stroke="#2B2A3A"
                strokeWidth={1.4}
              />
            </G>
          ) : (
            <FaceRect
              cx={cx}
              y={towerY}
              bw={towerBw}
              bh={towerH}
              face="l"
              u0={0.32}
              u1={0.68}
              v0={0.2}
              v1={0.42}
              fill={ART.skyBlue}
            />
          )}
          {L >= 9 ? (
            <Ellipse
              cx={cx}
              cy={topY - tw * 0.02}
              rx={towerBw * 0.55}
              ry={towerBw * 0.42}
              fill={ART.gold}
            />
          ) : null}
          <Pyramid
            cx={cx}
            y={towerY}
            bw={towerBw * 1.12}
            bh={towerH}
            rh={roofRise}
            c={faces(L >= 6 ? ART.gold : ART.royalBlue)}
          />
          {L < 10 ? <Flag x={cx} y={topY - roofRise} size={tw * 0.16} /> : null}
        </G>
      ) : (
        <Flag x={cx} y={wallY - wallH - tw * s.roofH} size={tw * 0.14} />
      )}

      {/* legendary crystal crown (level 10) */}
      {L === 10 ? (
        <G>
          <Polygon
            points={P([
              [cx, topY - roofRise - tw * 0.2],
              [cx + tw * 0.06, topY - roofRise - tw * 0.11],
              [cx, topY - roofRise - tw * 0.01],
              [cx - tw * 0.06, topY - roofRise - tw * 0.11],
            ])}
            fill={ART.crystal}
            stroke="#FFFFFF"
            strokeWidth={1.4}
          />
          <Polygon
            points={P([
              [cx, topY - roofRise - tw * 0.2],
              [cx + tw * 0.06, topY - roofRise - tw * 0.11],
              [cx, topY - roofRise - tw * 0.11],
            ])}
            fill="#FFFFFF"
            fillOpacity={0.55}
          />
          <Circle
            cx={cx - tw * 0.1}
            cy={topY - roofRise - tw * 0.16}
            r={tw * 0.012}
            fill="#FFFFFF"
          />
          <Circle
            cx={cx + tw * 0.11}
            cy={topY - roofRise - tw * 0.07}
            r={tw * 0.01}
            fill="#FFFFFF"
          />
        </G>
      ) : null}
    </G>
  );
}
