import { memo, useEffect } from 'react';
import { Circle, Ellipse, G } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Brand } from '../../constants/colors';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface Props {
  cx: number;
  cy: number;
  radius: number;
  gradientId: string;
  dragging: boolean;
  hinted: boolean;
}

/** Glossy spherical node with scale-on-select and a pulsing ring when hinted. */
function GameNodeBase({ cx, cy, radius, gradientId, dragging, hinted }: Props) {
  const scale = useSharedValue(1);
  const pulse = useSharedValue(0);

  useEffect(() => {
    scale.value = withSpring(dragging ? 1.3 : 1, { damping: 12, stiffness: 260 });
  }, [dragging, scale]);

  useEffect(() => {
    if (hinted) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 650, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 0 }),
        ),
        -1,
      );
    } else {
      pulse.value = withTiming(0, { duration: 150 });
    }
  }, [hinted, pulse]);

  const body = useAnimatedProps(() => ({ r: radius * scale.value }));
  const ring = useAnimatedProps(() => ({
    r: radius * (1.2 + pulse.value * 1.1),
    opacity: 0.9 * (1 - pulse.value),
  }));

  // Static decorations follow the lifted state without needing animated geometry.
  const s = dragging ? 1.3 : 1;
  return (
    <G>
      <Ellipse
        cx={cx}
        cy={cy + radius * s * 0.95}
        rx={radius * s * 0.95}
        ry={radius * s * 0.38}
        fill="#000"
        opacity={dragging ? 0.16 : 0.26}
      />
      {hinted ? (
        <AnimatedCircle
          cx={cx}
          cy={cy}
          fill="none"
          stroke={Brand.accent}
          strokeWidth={4}
          animatedProps={ring}
        />
      ) : null}
      <AnimatedCircle cx={cx} cy={cy} fill={`url(#${gradientId})`} animatedProps={body} />
      <AnimatedCircle
        cx={cx}
        cy={cy}
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth={1.5}
        animatedProps={body}
      />
      <Ellipse
        cx={cx - radius * s * 0.3}
        cy={cy - radius * s * 0.42}
        rx={radius * s * 0.42}
        ry={radius * s * 0.25}
        fill="#fff"
        fillOpacity={0.7}
      />
    </G>
  );
}

export const GameNode = memo(GameNodeBase);
