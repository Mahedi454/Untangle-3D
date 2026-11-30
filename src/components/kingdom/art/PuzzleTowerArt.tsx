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
  type Pt,
} from '../artKit';
import { Crystal, Glow } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 1x1 footprint (the building is tall and narrow). */
  tw: number;
}

const NODES = ['#6C4BFF', '#FF6B9A', '#FFC857', '#3FB27F', '#36B8FF'];

/** The puzzle emblem: a tiny untangled graph (nodes joined by edges) painted on a tower face. */
function Emblem({ c, s, color }: { c: Pt; s: number; color: string }) {
  const pts: Pt[] = [
    [c[0] - s * 0.5, c[1] + s * 0.3],
    [c[0] - s * 0.1, c[1] - s * 0.45],
    [c[0] + s * 0.5, c[1] - s * 0.05],
    [c[0] + s * 0.1, c[1] + s * 0.5],
  ];
  const edges: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [0, 2],
  ];
  return (
    <G>
      {edges.map(([a, b], i) => (
        <Line
          key={i}
          x1={pts[a][0]}
          y1={pts[a][1]}
          x2={pts[b][0]}
          y2={pts[b][1]}
          stroke={color}
          strokeWidth={s * 0.14}
        />
      ))}
      {pts.map((p, i) => (
        <Circle
          key={i}
          cx={p[0]}
          cy={p[1]}
          r={s * 0.17}
          fill={NODES[i % NODES.length]}
          stroke="#FFFFFF"
          strokeWidth={s * 0.05}
        />
      ))}
    </G>
  );
}

function FloatShape({
  x,
  y,
  s,
  kind,
  color,
}: {
  x: number;
  y: number;
  s: number;
  kind: number;
  color: string;
}) {
  if (kind % 3 === 0) {
    return (
      <Polygon
        points={P([
          [x, y - s],
          [x + s * 0.8, y],
          [x, y + s],
          [x - s * 0.8, y],
        ])}
        fill={color}
        stroke="#FFFFFF"
        strokeWidth={1}
      />
    );
  }
  if (kind % 3 === 1) {
    return (
      <Polygon
        points={P([
          [x, y - s],
          [x + s, y + s * 0.7],
          [x - s, y + s * 0.7],
        ])}
        fill={color}
        stroke="#FFFFFF"
        strokeWidth={1}
      />
    );
  }
  return <Circle cx={x} cy={y} r={s * 0.8} fill={color} stroke="#FFFFFF" strokeWidth={1} />;
}

/** Puzzle Tower: 10 levels, from a small stone tower to an iconic magical landmark. */
export function PuzzleTowerArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.1;
  const sections = L <= 2 ? 1 : L <= 4 ? 1 : L <= 5 ? 2 : L <= 6 ? 3 : 3;
  const baseBw = tw * (L <= 2 ? 0.4 : L <= 4 ? 0.44 : 0.5);
  const secH =
    tw * (L <= 1 ? 0.34 : L <= 2 ? 0.4 : L <= 4 ? 0.52 : L <= 6 ? 0.28 : L <= 8 ? 0.3 : 0.32);
  const baseH = L >= 3 ? tw * 0.05 : 0;
  const stone = L >= 3 ? '#B9C1D1' : '#9AA4B6';
  const gold = L >= 7;
  const glowColor = L >= 7 ? ART.crystal : ART.skyBlue;

  // stack of sections, each a bit narrower
  const secs: { y: number; bw: number; h: number }[] = [];
  let curY = y - baseH;
  const n = L >= 7 ? 3 : sections;
  for (let i = 0; i < n; i++) {
    const bw = baseBw * (1 - i * 0.14);
    const h = i === 0 ? secH : secH * 0.92;
    secs.push({ y: curY, bw, h });
    curY -= h;
  }
  const top = secs[secs.length - 1];
  const topY = top.y - top.h;
  const roofRise = tw * (L >= 7 ? 0.2 : 0.17);

  return (
    <G>
      {L >= 3 ? (
        <Glow
          x={cx}
          y={topY + top.h * 0.4}
          rx={tw * (L >= 9 ? 0.5 : 0.3)}
          ry={tw * (L >= 9 ? 0.5 : 0.3)}
          color={glowColor}
          strength={L === 10 ? 0.3 : L >= 7 ? 0.2 : 0.12}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.08}
        rx={tw * 0.42}
        ry={tw * 0.17}
        fill="#000"
        fillOpacity={0.22}
      />

      {baseH > 0 ? (
        <Prism
          cx={cx}
          y={y}
          bw={baseBw * (L >= 4 ? 1.4 : 1.22)}
          bh={baseH * (L >= 4 ? 1.5 : 1)}
          c={faces('#8E98A8')}
        />
      ) : null}

      {secs.map((s, i) => (
        <G key={i}>
          <Prism
            cx={cx}
            y={s.y}
            bw={s.bw}
            bh={s.h}
            c={faces(i === 0 ? stone : i === 1 ? '#C9D0DE' : '#D9DEEA')}
          />
          {/* stone courses (level 3+) */}
          {L >= 3
            ? [0.34, 0.68].map((v) => (
                <G key={v}>
                  <Line
                    x1={onFace(cx, s.y, s.bw, s.h, 'l', 0, v)[0]}
                    y1={onFace(cx, s.y, s.bw, s.h, 'l', 0, v)[1]}
                    x2={onFace(cx, s.y, s.bw, s.h, 'l', 1, v)[0]}
                    y2={onFace(cx, s.y, s.bw, s.h, 'l', 1, v)[1]}
                    stroke="#000"
                    strokeOpacity={0.14}
                    strokeWidth={1}
                  />
                  <Line
                    x1={onFace(cx, s.y, s.bw, s.h, 'r', 0, v)[0]}
                    y1={onFace(cx, s.y, s.bw, s.h, 'r', 0, v)[1]}
                    x2={onFace(cx, s.y, s.bw, s.h, 'r', 1, v)[0]}
                    y2={onFace(cx, s.y, s.bw, s.h, 'r', 1, v)[1]}
                    stroke="#000"
                    strokeOpacity={0.2}
                    strokeWidth={1}
                  />
                </G>
              ))
            : null}
          {/* decorative ring between sections (level 5+) */}
          {L >= 5 && i > 0 ? (
            <Prism cx={cx} y={s.y} bw={s.bw * 1.06} bh={tw * 0.018} c={faces(ART.gold)} />
          ) : null}
        </G>
      ))}

      {/* door */}
      <FaceRect
        cx={cx}
        y={secs[0].y}
        bw={secs[0].bw}
        bh={secs[0].h}
        face="r"
        u0={0.34}
        u1={0.66}
        v0={0.7}
        v1={1}
        fill="#3A2A5E"
      />

      {/* geometric decoration on the faces */}
      {L <= 2 ? (
        <G>
          <Polygon
            points={P([
              onFace(cx, secs[0].y, secs[0].bw, secs[0].h, 'l', 0.5, 0.22),
              onFace(cx, secs[0].y, secs[0].bw, secs[0].h, 'l', 0.72, 0.4),
              onFace(cx, secs[0].y, secs[0].bw, secs[0].h, 'l', 0.5, 0.58),
              onFace(cx, secs[0].y, secs[0].bw, secs[0].h, 'l', 0.28, 0.4),
            ])}
            fill={L === 1 ? '#6C4BFF' : '#FFC857'}
          />
          {L === 2 ? (
            <Circle
              cx={onFace(cx, secs[0].y, secs[0].bw, secs[0].h, 'r', 0.5, 0.35)[0]}
              cy={onFace(cx, secs[0].y, secs[0].bw, secs[0].h, 'r', 0.5, 0.35)[1]}
              r={tw * 0.035}
              fill="#FF6B9A"
            />
          ) : null}
        </G>
      ) : null}
      {L >= 3 ? (
        <Emblem
          c={onFace(cx, secs[0].y, secs[0].bw, secs[0].h, 'l', 0.5, 0.4)}
          s={tw * (L >= 6 ? 0.16 : 0.14)}
          color={L >= 7 ? ART.gold : glowColor}
        />
      ) : null}
      {L >= 5 && secs[1] ? (
        <Emblem
          c={onFace(cx, secs[1].y, secs[1].bw, secs[1].h, 'l', 0.5, 0.45)}
          s={tw * 0.12}
          color={glowColor}
        />
      ) : null}
      {L >= 4 && L < 7 ? (
        <Emblem
          c={onFace(cx, secs[0].y, secs[0].bw, secs[0].h, 'r', 0.5, 0.4)}
          s={tw * 0.12}
          color={glowColor}
        />
      ) : null}
      {L === 8 ? (
        <Emblem
          c={onFace(cx, secs[1].y, secs[1].bw, secs[1].h, 'l', 0.5, 0.45)}
          s={tw * 0.13}
          color={ART.gold}
        />
      ) : null}
      {L >= 3 && L < 7 ? (
        <G>
          {[0.25, 0.75].map((u) => (
            <Circle
              key={u}
              cx={onFace(cx, secs[0].y, secs[0].bw, secs[0].h, 'r', u, 0.35)[0]}
              cy={onFace(cx, secs[0].y, secs[0].bw, secs[0].h, 'r', u, 0.35)[1]}
              r={tw * 0.018}
              fill={glowColor}
              fillOpacity={0.9}
            />
          ))}
        </G>
      ) : null}

      {/* clock-like mechanism with gears (level 7+) */}
      {L >= 7 ? (
        <G>
          {(() => {
            const s = secs[1];
            const c = onFace(cx, s.y, s.bw, s.h, 'r', 0.5, 0.45);
            return (
              <G>
                <Circle
                  cx={c[0]}
                  cy={c[1]}
                  r={tw * 0.075}
                  fill="#FFFFFF"
                  stroke={ART.gold}
                  strokeWidth={2.4}
                />
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                  const a = (i * Math.PI) / 4;
                  return (
                    <Line
                      key={i}
                      x1={c[0] + Math.cos(a) * tw * 0.055}
                      y1={c[1] + Math.sin(a) * tw * 0.055}
                      x2={c[0] + Math.cos(a) * tw * 0.07}
                      y2={c[1] + Math.sin(a) * tw * 0.07}
                      stroke={ART.gold}
                      strokeWidth={1.2}
                    />
                  );
                })}
                <Line
                  x1={c[0]}
                  y1={c[1]}
                  x2={c[0]}
                  y2={c[1] - tw * 0.05}
                  stroke="#2B2A3A"
                  strokeWidth={1.6}
                />
                <Line
                  x1={c[0]}
                  y1={c[1]}
                  x2={c[0] + tw * 0.035}
                  y2={c[1] + tw * 0.01}
                  stroke="#2B2A3A"
                  strokeWidth={1.6}
                />
                <Circle cx={c[0]} cy={c[1]} r={tw * 0.01} fill={ART.gold} />
              </G>
            );
          })()}
        </G>
      ) : null}

      {/* roof */}
      <Pyramid
        cx={cx}
        y={topY + 0}
        bw={top.bw * 1.14}
        bh={0}
        rh={roofRise}
        c={faces(gold ? ART.royalBlue : L >= 3 ? '#6C4BFF' : '#2878E5')}
      />
      {L >= 7 ? (
        <G>
          <Line
            x1={cx - top.bw * 0.57}
            y1={topY}
            x2={cx}
            y2={topY + top.bw * 0.285}
            stroke={ART.gold}
            strokeWidth={2}
          />
          <Line
            x1={cx + top.bw * 0.57}
            y1={topY}
            x2={cx}
            y2={topY + top.bw * 0.285}
            stroke={ART.gold}
            strokeWidth={2}
          />
        </G>
      ) : null}
      {L === 2 ? (
        <Circle cx={cx} cy={topY - roofRise - tw * 0.01} r={tw * 0.02} fill={ART.gold} />
      ) : null}

      {/* crystal pieces around the tower (level 7+) */}
      {L >= 7 ? (
        <G>
          <Crystal
            x={cx - top.bw * 0.9}
            y={y + tw * 0.06}
            h={tw * 0.14}
            w={tw * 0.06}
            color={ART.crystal}
          />
          <Crystal
            x={cx + top.bw * 0.95}
            y={y + tw * 0.08}
            h={tw * 0.12}
            w={tw * 0.05}
            color="#B58CFF"
          />
        </G>
      ) : null}
      {L >= 7 ? (
        <Crystal
          x={cx}
          y={topY - roofRise + tw * 0.02}
          h={tw * (L >= 9 ? 0.26 : 0.18)}
          w={tw * (L >= 9 ? 0.1 : 0.07)}
          color={ART.crystal}
        />
      ) : null}

      {/* floating geometric ornaments (level 9+) */}
      {L >= 9
        ? [
            [-0.4, -0.18, 0.045, 0, '#B58CFF'],
            [0.42, -0.3, 0.05, 1, '#FF6B9A'],
            [-0.34, -0.52, 0.04, 2, ART.gold],
            [0.34, -0.66, 0.045, 0, ART.crystal],
          ].map(([dx, dy, s, k, col], i) => (
            <FloatShape
              key={i}
              x={cx + tw * (dx as number)}
              y={topY + tw * (dy as number) + top.h * 0.6}
              s={tw * (s as number)}
              kind={k as number}
              color={col as string}
            />
          ))
        : null}

      {/* floating rings and a node orbit (level 10) */}
      {L === 10 ? (
        <G>
          <Ellipse
            cx={cx}
            cy={topY + top.h * 0.3}
            rx={tw * 0.34}
            ry={tw * 0.11}
            fill="none"
            stroke={ART.gold}
            strokeWidth={2.4}
          />
          <Ellipse
            cx={cx}
            cy={topY - tw * 0.02}
            rx={tw * 0.24}
            ry={tw * 0.08}
            fill="none"
            stroke={ART.crystal}
            strokeWidth={2.2}
          />
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <Circle
                key={i}
                cx={cx + Math.cos(a) * tw * 0.34}
                cy={topY + top.h * 0.3 + Math.sin(a) * tw * 0.11}
                r={tw * 0.02}
                fill={NODES[i]}
                stroke="#FFFFFF"
                strokeWidth={1}
              />
            );
          })}
        </G>
      ) : null}
    </G>
  );
}
