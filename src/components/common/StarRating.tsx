import { Star } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Brand } from '../../constants/colors';
import { useTheme } from '../../hooks/useGame';

function AnimatedStar({
  filled,
  size,
  delay,
  animate,
}: {
  filled: boolean;
  size: number;
  delay: number;
  animate: boolean;
}) {
  const theme = useTheme();
  const scale = useSharedValue(animate ? 0 : 1);
  const rotate = useSharedValue(animate ? -40 : 0);
  useEffect(() => {
    if (!animate) return;
    scale.value = withDelay(
      delay,
      withSequence(withSpring(1.35, { damping: 6, stiffness: 220 }), withSpring(1, { damping: 8 })),
    );
    rotate.value = withDelay(delay, withTiming(0, { duration: 420 }));
  }, [animate, delay, scale, rotate]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));
  return (
    <Animated.View style={style}>
      <Star
        size={size}
        color={filled ? Brand.accentDark : theme.textMuted}
        fill={filled ? Brand.accent : 'transparent'}
        strokeWidth={filled ? 2 : 1.5}
        opacity={filled ? 1 : 0.45}
      />
    </Animated.View>
  );
}

interface Props {
  stars: number;
  size?: number;
  /** Plays the sequential reveal animation (used on the victory screen). */
  animate?: boolean;
  total?: number;
}

export function StarRating({ stars, size = 22, animate = false, total = 3 }: Props) {
  return (
    <View
      style={styles.row}
      accessibilityRole="image"
      accessibilityLabel={`${stars} of ${total} stars`}
    >
      {Array.from({ length: total }, (_, i) => (
        <AnimatedStar
          key={i}
          filled={i < stars}
          size={size}
          delay={400 + i * 350}
          animate={animate && i < stars}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center' },
});
