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

interface Props {
  /** 1..10 */
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 1x1 footprint. */
  tw: number;
}

function Smoke({ x, y, tw }: { x: number; y: number; tw: number }) {
  return (
    <G>
      <Circle cx={x} cy={y - tw * 0.05} r={tw * 0.035} fill="#FFFFFF" fillOpacity={0.75} />
      <Circle
        cx={x + tw * 0.03}
        cy={y - tw * 0.11}
        r={tw * 0.045}
        fill="#FFFFFF"
        fillOpacity={0.55}
      />
      <Circle
        cx={x + tw * 0.01}
        cy={y - tw * 0.19}
        r={tw * 0.055}
        fill="#FFFFFF"
        fillOpacity={0.35}
      />
    </G>
  );
}

function Chimney({ x, y, tw }: { x: number; y: number; tw: number }) {
  return (
    <G>
      <Prism cx={x} y={y} bw={tw * 0.1} bh={tw * 0.16} c={faces('#8E98B0')} />
      <Smoke x={x} y={y - tw * 0.16} tw={tw} />
    </G>
  );
}

function Gear({ x, y, r }: { x: number; y: number; r: number }) {
  const teeth = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  return (
    <G>
      {teeth.map((a) => (
        <Line
          key={a}
          x1={x + Math.cos(a) * r * 0.8}
          y1={y + Math.sin(a) * r * 0.8}
          x2={x + Math.cos(a) * r * 1.3}
          y2={y + Math.sin(a) * r * 1.3}
          stroke="#5E6678"
          strokeWidth={r * 0.55}
        />
      ))}
      <Circle cx={x} cy={y} r={r} fill="#A5AEC2" stroke="#5E6678" strokeWidth={1.2} />
      <Circle cx={x} cy={y} r={r * 0.35} fill="#5E6678" />
    </G>
  );
}

/** Builder's Hut: 10 levels, from a wooden hut to a royal construction headquarters. */
export function BuildersHutArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const stone = L >= 4;
  const twoFloors = L >= 9;
  const wallBw = tw * (L >= 9 ? 0.6 : L >= 6 ? 0.56 : 0.5);
  const wallH = tw * (L >= 9 ? 0.2 : L >= 4 ? 0.3 : 0.24);
  const baseH = stone ? tw * 0.05 : 0;
  const y = cy + tw * 0.04;
  const wallY = y - baseH;
  const wallColor = L >= 9 ? ART.warmWhite : stone ? ART.stone : ART.wood;
  const roofColor = L >= 10 ? ART.gold : L >= 9 ? ART.royalBlue : L >= 4 ? '#B5523B' : '#7A4A2A';
  const floorY = wallY - wallH; // ground of the second floor
  const topWallY = twoFloors ? floorY : wallY;
  const topWallH = twoFloors ? tw * 0.18 : wallH;

  return (
    <G>
      {L === 10 ? (
        <Ellipse
          cx={cx}
          cy={y - tw * 0.25}
          rx={tw * 0.36}
          ry={tw * 0.3}
          fill={ART.crystal}
          fillOpacity={0.2}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.06}
        rx={tw * 0.44}
        ry={tw * 0.2}
        fill="#000"
        fillOpacity={0.22}
      />

      {/* crane (level 8+), drawn behind the hut */}
      {L >= 8 ? (
        <G>
          <Line
            x1={cx - tw * 0.32}
            y1={y + tw * 0.02}
            x2={cx - tw * 0.32}
            y2={y - tw * 0.62}
            stroke="#5B4636"
            strokeWidth={tw * 0.045}
          />
          <Line
            x1={cx - tw * 0.32}
            y1={y - tw * 0.6}
            x2={cx + tw * 0.14}
            y2={y - tw * 0.52}
            stroke="#5B4636"
            strokeWidth={tw * 0.035}
          />
          <Line
            x1={cx + tw * 0.1}
            y1={y - tw * 0.52}
            x2={cx + tw * 0.1}
            y2={y - tw * 0.36}
            stroke="#2B2A3A"
            strokeWidth={1.3}
          />
          {L === 10 ? (
            <Polygon
              points={P([
                [cx + tw * 0.1, y - tw * 0.4],
                [cx + tw * 0.15, y - tw * 0.34],
                [cx + tw * 0.1, y - tw * 0.26],
                [cx + tw * 0.05, y - tw * 0.34],
              ])}
              fill={ART.crystal}
              stroke="#FFFFFF"
              strokeWidth={1}
            />
          ) : (
            <Rect
              x={cx + tw * 0.06}
              y={y - tw * 0.37}
              width={tw * 0.08}
              height={tw * 0.07}
              fill={ART.wood}
            />
          )}
        </G>
      ) : null}

      {/* storage shed (level 5+) */}
      {L >= 5 ? (
        <G>
          <Prism
            cx={cx - tw * 0.34}
            y={y + tw * 0.07}
            bw={tw * 0.26}
            bh={tw * 0.14}
            c={faces(ART.wood)}
          />
          <Pyramid
            cx={cx - tw * 0.34}
            y={y + tw * 0.07}
            bw={tw * 0.28}
            bh={tw * 0.14}
            rh={tw * 0.08}
            c={faces('#7A4A2A')}
          />
        </G>
      ) : null}

      {stone ? <Prism cx={cx} y={y} bw={wallBw * 1.08} bh={baseH} c={faces('#7E8797')} /> : null}
      <Prism cx={cx} y={wallY} bw={wallBw} bh={wallH} c={faces(wallColor)} />
      {twoFloors ? (
        <Prism cx={cx} y={floorY} bw={wallBw * 0.92} bh={topWallH} c={faces(ART.warmWhite)} />
      ) : null}

      {/* doors, windows */}
      <FaceRect
        cx={cx}
        y={wallY}
        bw={wallBw}
        bh={wallH}
        face="r"
        u0={0.38}
        u1={0.62}
        v0={0.42}
        v1={1}
        fill="#4A2F18"
      />
      <FaceRect
        cx={cx}
        y={wallY}
        bw={wallBw}
        bh={wallH}
        face="l"
        u0={0.3}
        u1={0.7}
        v0={0.3}
        v1={0.6}
        fill={ART.skyBlue}
      />
      {twoFloors ? (
        <FaceRect
          cx={cx}
          y={floorY}
          bw={wallBw * 0.92}
          bh={topWallH}
          face="l"
          u0={0.3}
          u1={0.7}
          v0={0.28}
          v1={0.62}
          fill={ART.skyBlue}
        />
      ) : null}

      <Pyramid
        cx={cx}
        y={topWallY}
        bw={wallBw * (twoFloors ? 1 : 1.1)}
        bh={topWallH}
        rh={tw * (twoFloors ? 0.16 : 0.18)}
        c={faces(roofColor)}
      />
      {L >= 9 ? (
        <Line
          x1={cx - wallBw * 0.5}
          y1={topWallY - topWallH}
          x2={cx}
          y2={topWallY - topWallH + wallBw * 0.25}
          stroke={ART.gold}
          strokeWidth={1.8}
        />
      ) : null}

      {/* chimneys */}
      {L >= 2 ? <Chimney x={cx + tw * 0.14} y={topWallY - topWallH - tw * 0.06} tw={tw} /> : null}
      {L >= 7 ? <Chimney x={cx - tw * 0.12} y={topWallY - topWallH - tw * 0.1} tw={tw} /> : null}

      {/* tool rack on the left wall (level 3+) */}
      {L >= 3
        ? [0.22, 0.5, 0.78].map((u, i) => (
            <Line
              key={i}
              x1={cx - wallBw / 2 + u * (wallBw / 2)}
              y1={wallY - wallH + u * (wallBw / 4) + wallH * 0.12}
              x2={cx - wallBw / 2 + u * (wallBw / 2)}
              y2={wallY - wallH + u * (wallBw / 4) + wallH * 0.9}
              stroke={i === 1 ? ART.gold : '#D9DEEA'}
              strokeWidth={1.6}
            />
          ))
        : null}

      {/* mechanical equipment (level 6+) */}
      {L >= 6 ? <Gear x={cx + wallBw * 0.3} y={wallY - wallH * 0.5} r={tw * 0.045} /> : null}

      {L >= 10 ? <Flag x={cx} y={topWallY - topWallH - tw * 0.16} size={tw * 0.24} /> : null}
    </G>
  );
}
