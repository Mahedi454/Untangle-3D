import { memo } from 'react';
import Svg, { Defs, Ellipse, Line, RadialGradient, Stop, Circle, G } from 'react-native-svg';
import { shade } from '../../constants/colors';
import { NODE_COLORS } from '../../constants/gameConfig';

/** A little tangle: glossy 3D balls joined by shadowed edges, floating over soft ground shadows. */
const NODES: { x: number; y: number }[] = [
  { x: 38, y: 62 },
  { x: 112, y: 30 },
  { x: 176, y: 70 },
  { x: 248, y: 32 },
  { x: 292, y: 66 },
];
const EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 2],
  [1, 3],
];
const R = 17;

function Hero3DSceneBase({ height = 100 }: { height?: number }) {
  return (
    <Svg width="100%" height={height} viewBox="0 0 330 100" preserveAspectRatio="xMidYMid meet">
      <Defs>
        {NODES.map((_, i) => {
          const base = NODE_COLORS[i % NODE_COLORS.length];
          return (
            <RadialGradient key={i} id={`ball${i}`} cx="50%" cy="50%" r="60%" fx="34%" fy="28%">
              <Stop offset="0" stopColor={shade(base, 0.45)} />
              <Stop offset="0.55" stopColor={base} />
              <Stop offset="1" stopColor={shade(base, -0.3)} />
            </RadialGradient>
          );
        })}
      </Defs>

      {/* ground shadows */}
      {NODES.map((n, i) => (
        <Ellipse
          key={`s${i}`}
          cx={n.x + 4}
          cy={n.y + R + 8}
          rx={R * 0.95}
          ry={5}
          fill="#1B1470"
          fillOpacity={0.35}
        />
      ))}

      {/* edges: dark underside first, then a light tube on top */}
      {EDGES.map(([a, b], i) => (
        <G key={`e${i}`}>
          <Line
            x1={NODES[a].x}
            y1={NODES[a].y + 4}
            x2={NODES[b].x}
            y2={NODES[b].y + 4}
            stroke="#1B1470"
            strokeOpacity={0.4}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <Line
            x1={NODES[a].x}
            y1={NODES[a].y}
            x2={NODES[b].x}
            y2={NODES[b].y}
            stroke="#FFFFFF"
            strokeOpacity={0.85}
            strokeWidth={4}
            strokeLinecap="round"
          />
        </G>
      ))}

      {/* glossy balls */}
      {NODES.map((n, i) => (
        <G key={`n${i}`}>
          <Circle cx={n.x} cy={n.y} r={R} fill={`url(#ball${i})`} />
          <Ellipse
            cx={n.x - R * 0.32}
            cy={n.y - R * 0.42}
            rx={R * 0.38}
            ry={R * 0.24}
            fill="#FFFFFF"
            fillOpacity={0.75}
          />
        </G>
      ))}
    </Svg>
  );
}

export const Hero3DScene = memo(Hero3DSceneBase);
