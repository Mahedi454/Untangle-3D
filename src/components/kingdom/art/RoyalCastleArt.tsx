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
import { Bush, Crystal, Glow, Tree } from './shared';

interface Props {
  level: number;
  cx: number;
  cy: number;
  /** Diamond width of the 3x3 footprint. */
  tw: number;
}

function Tower({
  x,
  y,
  tw,
  h,
  w,
  dome,
  crystal,
  flag,
}: {
  x: number;
  y: number;
  tw: number;
  h: number;
  w: number;
  dome: boolean;
  crystal: boolean;
  flag: boolean;
}) {
  const bw = tw * w;
  const bh = tw * h;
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
        v0={0.22}
        v1={0.4}
        fill={ART.skyBlue}
      />
      <FaceRect
        cx={x}
        y={y}
        bw={bw}
        bh={bh}
        face="l"
        u0={0}
        u1={1}
        v0={0.72}
        v1={0.78}
        fill={dome ? ART.gold : ART.royalBlue}
      />
      {dome ? (
        <G>
          <Ellipse
            cx={x}
            cy={y - bh - bw * 0.06}
            rx={bw * 0.66}
            ry={bw * 0.52}
            fill={ART.gold}
            stroke="#B8860B"
            strokeWidth={1.2}
          />
          <Ellipse
            cx={x - bw * 0.2}
            cy={y - bh - bw * 0.2}
            rx={bw * 0.2}
            ry={bw * 0.1}
            fill="#FFFFFF"
            fillOpacity={0.5}
          />
          {crystal ? (
            <Crystal x={x} y={y - bh - bw * 0.5} h={tw * 0.16} w={tw * 0.06} color={ART.crystal} />
          ) : (
            <Circle cx={x} cy={y - bh - bw * 0.7} r={tw * 0.014} fill={ART.gold} />
          )}
        </G>
      ) : (
        <G>
          <Pyramid
            cx={x}
            y={y}
            bw={bw * 1.18}
            bh={bh}
            rh={tw * (h > 0.45 ? 0.2 : 0.15)}
            c={faces(ART.royalBlue)}
          />
          {crystal ? (
            <Crystal
              x={x}
              y={y - bh - tw * 0.13}
              h={tw * 0.15}
              w={tw * 0.055}
              color={ART.crystal}
            />
          ) : null}
          {flag ? <Flag x={x} y={y - bh - tw * (h > 0.45 ? 0.2 : 0.15)} size={tw * 0.13} /> : null}
        </G>
      )}
    </G>
  );
}

/** Royal Castle: 10 levels, from a small stone keep to a spectacular crystal-crowned royal castle. */
export function RoyalCastleArt({ level, cx, cy, tw }: Props) {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const y = cy + tw * 0.14;
  const keepBw = tw * (L <= 2 ? 0.36 : L <= 4 ? 0.4 : 0.44);
  const keepH = tw * (L <= 2 ? 0.2 : L <= 4 ? 0.22 : L <= 6 ? 0.25 : L <= 8 ? 0.28 : 0.3);
  const baseH = L >= 3 ? tw * 0.04 : 0;
  const ky = y - baseH;
  const wings = L >= 5;
  const gold = L >= 5;

  return (
    <G>
      {L >= 9 ? (
        <Glow
          x={cx}
          y={y - tw * 0.34}
          rx={tw * 0.6}
          ry={tw * 0.45}
          color={ART.gold}
          strength={L === 10 ? 0.34 : 0.14}
        />
      ) : null}
      {L === 10 ? (
        <Glow
          x={cx}
          y={y - tw * 0.5}
          rx={tw * 0.32}
          ry={tw * 0.4}
          color={ART.crystal}
          strength={0.3}
        />
      ) : null}
      <Ellipse
        cx={cx + tw * 0.03}
        cy={y + tw * 0.14}
        rx={tw * 0.6}
        ry={tw * 0.24}
        fill="#000"
        fillOpacity={0.2}
      />

      {/* landscaped surroundings (level 7+) */}
      {L >= 7 ? (
        <G>
          <Bush x={cx - tw * 0.46} y={y + tw * 0.26} r={tw * 0.045} color="#2F7D3A" />
          <Bush x={cx + tw * 0.46} y={y + tw * 0.28} r={tw * 0.045} color="#2F7D3A" />
          <Tree x={cx - tw * 0.56} y={y + tw * 0.12} s={tw * 0.3} />
          <Tree x={cx + tw * 0.58} y={y + tw * 0.14} s={tw * 0.3} />
        </G>
      ) : null}

      {/* centre back tower (levels 4-8) */}
      {L >= 4 && L < 9 ? (
        <Tower
          x={cx}
          y={y - tw * 0.16}
          tw={tw}
          h={L >= 7 ? 0.42 : 0.3}
          w={0.12}
          dome={L >= 7}
          crystal={false}
          flag={L < 7}
        />
      ) : null}

      {/* back towers (level 9+) */}
      {L >= 9 ? (
        <G>
          <Tower
            x={cx - tw * 0.2}
            y={y - tw * 0.14}
            tw={tw}
            h={0.4}
            w={0.1}
            dome
            crystal={L === 10}
            flag={false}
          />
          <Tower
            x={cx + tw * 0.2}
            y={y - tw * 0.14}
            tw={tw}
            h={0.4}
            w={0.1}
            dome
            crystal={L === 10}
            flag={false}
          />
        </G>
      ) : null}

      {/* wings (level 5+) */}
      {wings ? (
        <G>
          {[-1, 1].map((d) => (
            <G key={d}>
              <Prism
                cx={cx + d * tw * 0.36}
                y={y + tw * 0.03}
                bw={tw * 0.3}
                bh={tw * (L >= 7 ? 0.24 : 0.2)}
                c={faces(ART.warmWhite)}
              />
              <Pyramid
                cx={cx + d * tw * 0.36}
                y={y + tw * 0.03}
                bw={tw * 0.33}
                bh={tw * (L >= 7 ? 0.24 : 0.2)}
                rh={tw * 0.13}
                c={faces(ART.royalBlue)}
              />
              <FaceRect
                cx={cx + d * tw * 0.36}
                y={y + tw * 0.03}
                bw={tw * 0.3}
                bh={tw * (L >= 7 ? 0.24 : 0.2)}
                face="l"
                u0={0.25}
                u1={0.75}
                v0={0.3}
                v1={0.6}
                fill={ART.skyBlue}
              />
              {L >= 5 ? (
                <Prism
                  cx={cx + d * tw * 0.36}
                  y={y + tw * 0.03 - tw * (L >= 7 ? 0.24 : 0.2)}
                  bw={tw * 0.33}
                  bh={tw * 0.018}
                  c={faces(ART.gold)}
                />
              ) : null}
            </G>
          ))}
        </G>
      ) : null}

      {/* towers */}
      {L >= 2 ? (
        <Tower
          x={cx - tw * (L >= 3 ? 0.34 : 0.28)}
          y={y - tw * 0.02}
          tw={tw}
          h={L >= 7 ? 0.5 : 0.38}
          w={0.13}
          dome={L >= 7}
          crystal={L === 10}
          flag={L >= 5 && L < 7}
        />
      ) : null}
      {L >= 3 ? (
        <Tower
          x={cx + tw * 0.34}
          y={y - tw * 0.02}
          tw={tw}
          h={L >= 7 ? 0.5 : 0.38}
          w={0.13}
          dome={L >= 7}
          crystal={L === 10}
          flag={L >= 5 && L < 7}
        />
      ) : null}
      {L >= 6 ? (
        <>
          <Tower
            x={cx - tw * 0.5}
            y={y + tw * 0.08}
            tw={tw}
            h={0.3}
            w={0.1}
            dome={L >= 9}
            crystal={L === 10}
            flag={L < 9}
          />
          <Tower
            x={cx + tw * 0.5}
            y={y + tw * 0.08}
            tw={tw}
            h={0.3}
            w={0.1}
            dome={L >= 9}
            crystal={L === 10}
            flag={L < 9}
          />
        </>
      ) : null}

      {/* staircase: two steps from level 4, a grand four-step staircase from level 7 */}
      {L >= 4 ? (
        <G>
          {(L >= 7 ? [0, 1, 2, 3] : [0, 1]).map((i) => (
            <Prism
              key={i}
              cx={cx}
              y={y + tw * 0.16 - i * tw * 0.012}
              bw={tw * (0.3 - i * 0.03)}
              bh={tw * 0.012}
              c={faces(i % 2 ? '#E4D5A2' : '#F3E7C4')}
            />
          ))}
        </G>
      ) : null}

      {/* central keep */}
      {baseH > 0 ? <Prism cx={cx} y={y} bw={keepBw * 1.1} bh={baseH} c={faces('#8E98A8')} /> : null}
      <Prism cx={cx} y={ky} bw={keepBw} bh={keepH} c={faces(ART.warmWhite)} />
      {L >= 8 ? (
        <Prism cx={cx} y={ky - keepH} bw={keepBw * 0.8} bh={tw * 0.18} c={faces(ART.warmWhite)} />
      ) : null}
      {L >= 8 ? (
        <FaceRect
          cx={cx}
          y={ky - keepH}
          bw={keepBw * 0.8}
          bh={tw * 0.18}
          face="l"
          u0={0.3}
          u1={0.7}
          v0={0.3}
          v1={0.7}
          fill={ART.skyBlue}
        />
      ) : null}
      {L >= 8 ? (
        <Ellipse
          cx={cx}
          cy={ky - keepH - tw * 0.18 - tw * 0.02}
          rx={tw * 0.13}
          ry={tw * 0.1}
          fill={ART.gold}
          stroke="#B8860B"
          strokeWidth={1.2}
        />
      ) : (
        <Pyramid
          cx={cx}
          y={ky}
          bw={keepBw * 1.1}
          bh={keepH}
          rh={tw * (L <= 2 ? 0.15 : 0.18)}
          c={faces(ART.royalBlue)}
        />
      )}
      {gold && L < 8 ? (
        <G>
          <Line
            x1={cx - keepBw * 0.55}
            y1={ky - keepH}
            x2={cx}
            y2={ky - keepH + keepBw * 0.275}
            stroke={ART.gold}
            strokeWidth={2}
          />
          <Line
            x1={cx + keepBw * 0.55}
            y1={ky - keepH}
            x2={cx}
            y2={ky - keepH + keepBw * 0.275}
            stroke={ART.gold}
            strokeWidth={2}
          />
        </G>
      ) : null}

      {/* grand entrance */}
      <FaceRect
        cx={cx}
        y={ky}
        bw={keepBw}
        bh={keepH}
        face="r"
        u0={0.36}
        u1={0.64}
        v0={0.36}
        v1={1}
        fill={L >= 9 ? ART.gold : '#3A2A1E'}
      />
      {L >= 4 ? (
        <FaceRect
          cx={cx}
          y={ky}
          bw={keepBw}
          bh={keepH}
          face="r"
          u0={0.32}
          u1={0.68}
          v0={0.28}
          v1={0.38}
          fill={ART.gold}
        />
      ) : null}
      <FaceRect
        cx={cx}
        y={ky}
        bw={keepBw}
        bh={keepH}
        face="l"
        u0={0.25}
        u1={0.75}
        v0={0.3}
        v1={0.62}
        fill={ART.skyBlue}
      />
      {L >= 5
        ? [0.12, 0.26, 0.74, 0.88].map((u) => {
            const a = onFace(cx, ky, keepBw, keepH, 'r', u, 0.08);
            const b = onFace(cx, ky, keepBw, keepH, 'r', u, 1);
            return (
              <Line
                key={u}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1]}
                stroke="#FFFFFF"
                strokeWidth={2.6}
              />
            );
          })
        : null}
      {L >= 5 ? (
        <Line
          x1={onFace(cx, ky, keepBw, keepH, 'r', 0.06, 0.58)[0]}
          y1={onFace(cx, ky, keepBw, keepH, 'r', 0.06, 0.58)[1]}
          x2={onFace(cx, ky, keepBw, keepH, 'r', 0.94, 0.58)[0]}
          y2={onFace(cx, ky, keepBw, keepH, 'r', 0.94, 0.58)[1]}
          stroke={ART.gold}
          strokeWidth={2}
        />
      ) : null}

      {/* flags (levels 2-6) */}
      {L >= 1 && L <= 6 ? (
        <Flag x={cx} y={ky - keepH - tw * (L <= 2 ? 0.15 : 0.18)} size={tw * 0.12} />
      ) : null}

      {/* legendary crowning spire and banners (level 10) */}
      {L === 10 ? (
        <G>
          <Crystal
            x={cx}
            y={ky - keepH - tw * 0.18 - tw * 0.1}
            h={tw * 0.34}
            w={tw * 0.13}
            color={ART.crystal}
          />
          <Circle cx={cx - tw * 0.1} cy={ky - keepH - tw * 0.36} r={tw * 0.012} fill="#FFFFFF" />
          <Circle cx={cx + tw * 0.11} cy={ky - keepH - tw * 0.28} r={tw * 0.01} fill="#FFFFFF" />
          {[-0.14, 0.14].map((dx) => (
            <Polygon
              key={dx}
              points={P([
                [cx + tw * dx - tw * 0.025, y + tw * 0.04 - tw * 0.18],
                [cx + tw * dx + tw * 0.025, y + tw * 0.04 - tw * 0.18],
                [cx + tw * dx + tw * 0.025, y + tw * 0.04],
                [cx + tw * dx, y + tw * 0.04 - tw * 0.04],
                [cx + tw * dx - tw * 0.025, y + tw * 0.04],
              ])}
              fill={ART.royalBlue}
              stroke={ART.gold}
              strokeWidth={1}
            />
          ))}
          <Rect
            x={cx - tw * 0.62}
            y={y - tw * 0.1}
            width={tw * 0.04}
            height={tw * 0.2}
            fill={ART.royalBlue}
            stroke={ART.gold}
            strokeWidth={1}
          />
          <Rect
            x={cx + tw * 0.58}
            y={y - tw * 0.08}
            width={tw * 0.04}
            height={tw * 0.2}
            fill={ART.royalBlue}
            stroke={ART.gold}
            strokeWidth={1}
          />
        </G>
      ) : null}
    </G>
  );
}
