import { useEffect } from 'react';
import Svg, { Circle, Defs, Line, RadialGradient, Stop } from 'react-native-svg';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Brand, shade } from '../../constants/colors';
import { NODE_COLORS } from '../../constants/gameConfig';

const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type P = { x: number; y: number };

/** A small ladder graph: planar when "solved", crossing when "tangled". */
const SOLVED: P[] = [
  { x: 0.2, y: 0.3 },
  { x: 0.5, y: 0.2 },
  { x: 0.8, y: 0.3 },
  { x: 0.2, y: 0.72 },
  { x: 0.5, y: 0.82 },
  { x: 0.8, y: 0.72 },
];
const PERM = [4, 3, 5, 0, 2, 1];
const TANGLED: P[] = PERM.map((i) => SOLVED[i]);
const EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [3, 4],
  [4, 5],
  [0, 3],
  [1, 4],
  [2, 5],
  [0, 4],
];

function AnimEdge({
  a,
  b,
  progress,
  size,
}: {
  a: number;
  b: number;
  progress: { value: number };
  size: number;
}) {
  const props = useAnimatedProps(() => {
    const t = progress.value;
    const x = (i: number) => (TANGLED[i].x + (SOLVED[i].x - TANGLED[i].x) * t) * size;
    const y = (i: number) => (TANGLED[i].y + (SOLVED[i].y - TANGLED[i].y) * t) * size;
    return {
      x1: x(a),
      y1: y(a),
      x2: x(b),
      y2: y(b),
      stroke: interpolateColor(t, [0, 0.85, 1], [Brand.danger, Brand.danger, Brand.cyan]),
    };
  });
  return <AnimatedLine animatedProps={props} strokeWidth={size * 0.022} strokeLinecap="round" />;
}

function AnimNode({ i, progress, size }: { i: number; progress: { value: number }; size: number }) {
  const props = useAnimatedProps(() => {
    const t = progress.value;
    return {
      cx: (TANGLED[i].x + (SOLVED[i].x - TANGLED[i].x) * t) * size,
      cy: (TANGLED[i].y + (SOLVED[i].y - TANGLED[i].y) * t) * size,
    };
  });
  return <AnimatedCircle animatedProps={props} r={size * 0.055} fill={`url(#un-${i})`} />;
}

interface Props {
  size: number;
  /** Delay before the untangling starts (ms). */
  delay?: number;
  duration?: number;
}

/** Looks like lines gradually untangling: nodes glide from a crossing layout to a planar one. */
export function UntangleAnimation({ size, delay = 400, duration = 1800 }: Props) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = 0;
    progress.value = withDelay(
      delay,
      withTiming(1, { duration, easing: Easing.inOut(Easing.cubic) }),
    );
  }, [delay, duration, progress]);

  return (
    <Svg width={size} height={size}>
      <Defs>
        {SOLVED.map((_, i) => {
          const c = NODE_COLORS[i % NODE_COLORS.length];
          return (
            <RadialGradient
              key={i}
              id={`un-${i}`}
              cx="35%"
              cy="30%"
              rx="75%"
              ry="75%"
              fx="35%"
              fy="30%"
            >
              <Stop offset="0" stopColor={shade(c, 0.55)} />
              <Stop offset="0.45" stopColor={c} />
              <Stop offset="1" stopColor={shade(c, -0.35)} />
            </RadialGradient>
          );
        })}
      </Defs>
      {EDGES.map(([a, b]) => (
        <AnimEdge key={`${a}-${b}`} a={a} b={b} progress={progress} size={size} />
      ))}
      {SOLVED.map((_, i) => (
        <AnimNode key={i} i={i} progress={progress} size={size} />
      ))}
    </Svg>
  );
}
