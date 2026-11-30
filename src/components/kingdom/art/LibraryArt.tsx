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

const BOOKS = ['#E8563F', '#2878E5', '#FFC857', '#3FB27F', '#B58CFF'];

function Tower({ x, y, tw, dome }: { x: number; y: number; tw: number; dome: boolean }) {
  const bw = tw * 0.15;
  const bh = tw * 0.44;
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
        v0={0.28}
        v1={0.5}
        fill={ART.skyBlue}
      />
      {dome ? (
        <G>
          <Ellipse
            cx={x}
            cy={y - bh - tw * 0.015}
            rx={bw * 0.62}
            ry={bw * 0.5}
            fill={ART.gold}
            stroke="#B8860B"
            strokeWidth={1}
          />
          <Circle cx={x} cy={y - bh - tw * 0.08} r={tw * 0.018} fill={ART.gold} />
        </G>
      ) : (
        <Pyramid cx={x} y={y} bw={bw * 1.16} bh={bh} rh={tw * 0.18} c={faces(ART.royalBlue)} />
      )}
    </G>
  );
}

/** Library: 10 levels, from a wooden reading house to a magnificent royal library. */
export function LibraryArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.12;
  const stone = L >= 3;
  const two = L >= 5;
  const baseH = stone ? tw * 0.05 : 0;
  const bw = tw * (L <= 2 ? 0.44 : L <= 4 ? 0.54 : 0.62);
  const bh = tw * (L <= 2 ? 0.2 : L <= 4 ? 0.26 : 0.24);
  const gy = y - baseH;
  const wall = L >= 9 ? ART.warmWhite : stone ? '#D9CDB0' : ART.wood;
  const roof = L >= 7 ? ART.royalBlue : stone ? '#B5523B' : '#7A4A2A';
  const upBw = bw * 0.9;
  const upBh = tw * 0.2;
  const topY = two ? gy - bh : gy;
  const topBw = two ? upBw : bw;
  const topH = two ? upBh : bh;
  const roofRise = tw * (L >= 7 ? 0.14 : 0.17);

  const books = (
    face: 'l' | 'r',
    bwv: number,
    bhv: number,
    yy: number,
    u0: number,
    u1: number,
    v: number,
    n: number,
  ) => (
    <G>
      {Array.from({ length: n }, (_, i) => {
        const u = u0 + ((u1 - u0) * i) / n;
        const p = onFace(cx, yy, bwv, bhv, face, u, v);
        const q = onFace(cx, yy, bwv, bhv, face, u + ((u1 - u0) / n) * 0.8, v);
        return (
          <Polygon
            key={i}
            points={P([p, q, [q[0], q[1] + bhv * 0.2], [p[0], p[1] + bhv * 0.2]])}
            fill={BOOKS[i % BOOKS.length]}
          />
        );
      })}
    </G>
  );

  return (
    <G>
      {L >= 9 ? (
        <Glow
          x={cx}
          y={y - tw * 0.26}
          rx={tw * 0.5}
          ry={tw * 0.34}
          color={ART.crystal}
          strength={L === 10 ? 0.26 : 0.14}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.1}
        rx={tw * 0.56}
        ry={tw * 0.21}
        fill="#000"
        fillOpacity={0.2}
      />

      {/* expanded wings (level 7+) */}
      {L >= 7 ? (
        <G>
          {[-1, 1].map((d) => (
            <G key={d}>
              <Prism
                cx={cx + d * tw * 0.36}
                y={y + tw * 0.02}
                bw={tw * (L >= 8 ? 0.3 : 0.26)}
                bh={tw * 0.2}
                c={faces(ART.warmWhite)}
              />
              <Pyramid
                cx={cx + d * tw * 0.36}
                y={y + tw * 0.02}
                bw={tw * (L >= 8 ? 0.33 : 0.29)}
                bh={tw * 0.2}
                rh={tw * 0.12}
                c={faces(ART.royalBlue)}
              />
              <FaceRect
                cx={cx + d * tw * 0.36}
                y={y + tw * 0.02}
                bw={tw * (L >= 8 ? 0.3 : 0.26)}
                bh={tw * 0.2}
                face="l"
                u0={0.25}
                u1={0.75}
                v0={0.3}
                v1={0.62}
                fill={ART.skyBlue}
              />
            </G>
          ))}
        </G>
      ) : null}

      {/* corner towers (level 9+) */}
      {L >= 9 ? (
        <G>
          <Tower x={cx - tw * 0.5} y={y - tw * 0.02} tw={tw} dome={L === 10} />
          <Tower x={cx + tw * 0.5} y={y - tw * 0.02} tw={tw} dome={L === 10} />
        </G>
      ) : null}

      {baseH > 0 ? <Prism cx={cx} y={y} bw={bw * 1.1} bh={baseH} c={faces('#8E98A8')} /> : null}
      <Prism cx={cx} y={gy} bw={bw} bh={bh} c={faces(wall)} />
      {two ? (
        <Prism
          cx={cx}
          y={topY}
          bw={topBw}
          bh={topH}
          c={faces(L >= 9 ? ART.warmWhite : '#E8DCC0')}
        />
      ) : null}
      <Pyramid cx={cx} y={topY} bw={topBw * 1.08} bh={topH} rh={roofRise} c={faces(roof)} />
      {L >= 6 ? (
        <G>
          <Line
            x1={cx - topBw * 0.54}
            y1={topY - topH}
            x2={cx}
            y2={topY - topH + topBw * 0.27}
            stroke={ART.gold}
            strokeWidth={2}
          />
          <Line
            x1={cx + topBw * 0.54}
            y1={topY - topH}
            x2={cx}
            y2={topY - topH + topBw * 0.27}
            stroke={ART.gold}
            strokeWidth={2}
          />
        </G>
      ) : null}

      {/* chimney and smoke (level 2+, small houses) */}
      {L >= 2 && L <= 4 ? (
        <G>
          <Prism
            cx={cx + tw * 0.12}
            y={topY - topH - tw * 0.03}
            bw={tw * 0.07}
            bh={tw * 0.12}
            c={faces('#8E98B0')}
          />
          <Circle
            cx={cx + tw * 0.12}
            cy={topY - topH - tw * 0.17}
            r={tw * 0.025}
            fill="#FFFFFF"
            fillOpacity={0.7}
          />
          <Circle
            cx={cx + tw * 0.14}
            cy={topY - topH - tw * 0.22}
            r={tw * 0.032}
            fill="#FFFFFF"
            fillOpacity={0.45}
          />
        </G>
      ) : null}
      {L === 2 ? (
        <G>
          <Prism
            cx={cx - tw * 0.3}
            y={y + tw * 0.06}
            bw={tw * 0.16}
            bh={tw * 0.1}
            c={faces('#7A4A2A')}
          />
          {BOOKS.map((c, i) => (
            <Rect
              key={i}
              x={cx - tw * 0.36 + i * tw * 0.025}
              y={y + tw * 0.06 - tw * 0.1}
              width={tw * 0.02}
              height={tw * 0.05}
              fill={c}
            />
          ))}
        </G>
      ) : null}

      {/* entrance */}
      <FaceRect
        cx={cx}
        y={gy}
        bw={bw}
        bh={bh}
        face="r"
        u0={0.38}
        u1={0.62}
        v0={0.4}
        v1={1}
        fill={L >= 9 ? ART.gold : '#4A2F18'}
      />
      {L >= 3 ? (
        <FaceRect
          cx={cx}
          y={gy}
          bw={bw}
          bh={bh}
          face="r"
          u0={0.35}
          u1={0.65}
          v0={0.3}
          v1={0.4}
          fill={ART.warmWhite}
        />
      ) : null}

      {/* windows with visible bookshelves */}
      <FaceRect
        cx={cx}
        y={gy}
        bw={bw}
        bh={bh}
        face="l"
        u0={0.16}
        u1={0.84}
        v0={0.28}
        v1={0.76}
        fill={L >= 3 ? ART.skyBlue : '#5B3A1E'}
      />
      {books('l', bw, bh, gy, 0.2, 0.8, 0.34, 5)}
      {books('l', bw, bh, gy, 0.2, 0.8, 0.56, 5)}
      {L >= 4 ? (
        <FaceRect
          cx={cx}
          y={gy}
          bw={bw}
          bh={bh}
          face="r"
          u0={0.08}
          u1={0.26}
          v0={0.3}
          v1={0.66}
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
          u0={0.2}
          u1={0.8}
          v0={0.28}
          v1={0.68}
          fill={ART.skyBlue}
        />
      ) : null}

      {/* columns and balcony (level 5+) */}
      {L >= 5
        ? (L >= 6 ? [0.12, 0.28, 0.72, 0.88] : [0.2, 0.8]).map((u) => {
            const a = onFace(cx, gy, bw, bh, 'r', u, 0.06);
            const b = onFace(cx, gy, bw, bh, 'r', u, 1);
            return (
              <Line
                key={u}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1]}
                stroke="#FFFFFF"
                strokeWidth={3}
              />
            );
          })
        : null}
      {L >= 5 ? (
        <Line
          x1={onFace(cx, topY, topBw, topH, 'r', 0.1, 1)[0]}
          y1={onFace(cx, topY, topBw, topH, 'r', 0.1, 1)[1]}
          x2={onFace(cx, topY, topBw, topH, 'r', 0.9, 1)[0]}
          y2={onFace(cx, topY, topBw, topH, 'r', 0.9, 1)[1]}
          stroke={ART.gold}
          strokeWidth={2.4}
        />
      ) : null}

      {/* dome and clock (level 7+) */}
      {L >= 7 ? (
        <G>
          <Ellipse
            cx={cx}
            cy={topY - topH - roofRise * 0.6}
            rx={tw * (L >= 8 ? 0.15 : 0.12)}
            ry={tw * (L >= 8 ? 0.12 : 0.1)}
            fill={L >= 9 ? ART.crystal : ART.gold}
            fillOpacity={L >= 9 ? 0.92 : 1}
            stroke={ART.gold}
            strokeWidth={1.6}
          />
          <Line
            x1={cx}
            y1={topY - topH - roofRise * 0.6 - tw * 0.12}
            x2={cx}
            y2={topY - topH - roofRise * 0.6 - tw * 0.2}
            stroke="#5B4636"
            strokeWidth={1.3}
          />
          <Circle
            cx={cx}
            cy={topY - topH - roofRise * 0.6 - tw * 0.21}
            r={tw * 0.02}
            fill={ART.gold}
          />
          {/* clock ornament over the entrance */}
          <Circle
            cx={onFace(cx, topY, topBw, topH, 'l', 0.5, 0.45)[0]}
            cy={onFace(cx, topY, topBw, topH, 'l', 0.5, 0.45)[1]}
            r={tw * 0.045}
            fill="#FFFFFF"
            stroke={ART.gold}
            strokeWidth={1.6}
          />
          <Line
            x1={onFace(cx, topY, topBw, topH, 'l', 0.5, 0.45)[0]}
            y1={onFace(cx, topY, topBw, topH, 'l', 0.5, 0.45)[1]}
            x2={onFace(cx, topY, topBw, topH, 'l', 0.5, 0.45)[0]}
            y2={onFace(cx, topY, topBw, topH, 'l', 0.5, 0.45)[1] - tw * 0.03}
            stroke="#2B2A3A"
            strokeWidth={1.2}
          />
          <Line
            x1={onFace(cx, topY, topBw, topH, 'l', 0.5, 0.45)[0]}
            y1={onFace(cx, topY, topBw, topH, 'l', 0.5, 0.45)[1]}
            x2={onFace(cx, topY, topBw, topH, 'l', 0.5, 0.45)[0] + tw * 0.022}
            y2={onFace(cx, topY, topBw, topH, 'l', 0.5, 0.45)[1]}
            stroke="#2B2A3A"
            strokeWidth={1.2}
          />
        </G>
      ) : null}

      {/* flags, crystal and garden */}
      {L === 8 ? <Flag x={cx + tw * 0.36} y={y - tw * 0.2} size={tw * 0.16} /> : null}
      {L === 10 ? (
        <G>
          <Crystal
            x={cx}
            y={topY - topH - roofRise * 0.6 - tw * 0.18}
            h={tw * 0.18}
            w={tw * 0.08}
            color={ART.crystal}
          />
          <Rect
            x={cx - tw * 0.58}
            y={y - tw * 0.4}
            width={tw * 0.05}
            height={tw * 0.16}
            fill={ART.royalBlue}
            stroke={ART.gold}
            strokeWidth={1}
          />
          <Rect
            x={cx + tw * 0.53}
            y={y - tw * 0.4}
            width={tw * 0.05}
            height={tw * 0.16}
            fill={ART.royalBlue}
            stroke={ART.gold}
            strokeWidth={1}
          />
        </G>
      ) : null}
      {L >= 7 ? <Bush x={cx - tw * 0.2} y={y + tw * 0.3} r={tw * 0.05} color="#2F7D3A" /> : null}
      {L >= 7 ? <Bush x={cx + tw * 0.22} y={y + tw * 0.32} r={tw * 0.05} color="#2F7D3A" /> : null}
    </G>
  );
}
