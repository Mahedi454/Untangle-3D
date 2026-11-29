import { memo, useEffect } from 'react';
import { Line } from 'react-native-svg';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Brand } from '../../constants/colors';

const AnimatedLine = Animated.createAnimatedComponent(Line);

interface Props {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  intersecting: boolean;
  solved: boolean;
  normalColor: string;
  shadowColor: string;
  width: number;
}

/** A board edge; its colour transitions smoothly between normal, crossing (red) and solved (green). */
function GameEdgeBase({
  x1,
  y1,
  x2,
  y2,
  intersecting,
  solved,
  normalColor,
  shadowColor,
  width,
}: Props) {
  const state = useSharedValue(0);
  useEffect(() => {
    state.value = withTiming(solved ? 2 : intersecting ? 1 : 0, { duration: 220 });
  }, [intersecting, solved, state]);

  const animatedProps = useAnimatedProps(() => ({
    stroke: interpolateColor(state.value, [0, 1, 2], [normalColor, Brand.danger, Brand.success]),
  }));

  return (
    <>
      <Line
        x1={x1}
        y1={y1 + width * 0.6}
        x2={x2}
        y2={y2 + width * 0.6}
        stroke={shadowColor}
        strokeWidth={width + 1}
        strokeLinecap="round"
      />
      <AnimatedLine
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        strokeWidth={width}
        strokeLinecap="round"
        animatedProps={animatedProps}
      />
    </>
  );
}

export const GameEdge = memo(GameEdgeBase);
