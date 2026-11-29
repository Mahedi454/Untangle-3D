import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Brand, darkTheme } from '../../constants/colors';
import { Typography } from '../../constants/typography';

function Dot({ color, delay }: { color: string; delay: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    const t = setTimeout(() => {
      y.value = withRepeat(
        withSequence(
          withTiming(-16, { duration: 380, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 380, easing: Easing.in(Easing.quad) }),
        ),
        -1,
      );
    }, delay);
    return () => clearTimeout(t);
  }, [delay, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

export function LoadingDots() {
  return (
    <View style={styles.dots}>
      <Dot color={Brand.primary} delay={0} />
      <Dot color={Brand.secondary} delay={120} />
      <Dot color={Brand.accent} delay={240} />
      <Dot color={Brand.cyan} delay={360} />
    </View>
  );
}

/** Full-screen loading view shown while stored data is restored. */
export function LoadingScreen({ label = 'Loading…' }: { label?: string }) {
  return (
    <LinearGradient colors={[...darkTheme.backgroundGradient]} style={styles.root}>
      <Text style={styles.title}>UNTANGLE 3D</Text>
      <LoadingDots />
      <Text style={styles.label}>{label}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28 },
  title: { ...Typography.display, color: '#fff' },
  dots: { flexDirection: 'row', gap: 14, height: 40, alignItems: 'flex-end' },
  dot: { width: 18, height: 18, borderRadius: 9 },
  label: { ...Typography.body, color: darkTheme.textMuted },
});
