import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Brand } from '../../constants/colors';
import { NODE_COLORS } from '../../constants/gameConfig';
import { Typography } from '../../constants/typography';

function Bubble({ color, size, delay }: { color: string; size: number; delay: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-6, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
      ),
    );
  }, [delay, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
        styles.bubble,
        style,
      ]}
    >
      <View
        style={[
          styles.shine,
          { width: size * 0.38, height: size * 0.26, top: size * 0.14, left: size * 0.16 },
        ]}
      />
    </Animated.View>
  );
}

/** UNTANGLE 3D wordmark with floating glossy nodes. */
export function Logo({
  compact = false,
  color = Brand.primary,
}: {
  compact?: boolean;
  color?: string;
}) {
  const size = compact ? 26 : 40;
  return (
    <View style={styles.wrap} accessibilityRole="header" accessibilityLabel="Untangle 3D">
      <View style={styles.row}>
        {NODE_COLORS.slice(0, 4).map((c, i) => (
          <Bubble key={c} color={c} size={compact ? 16 : 24} delay={i * 180} />
        ))}
      </View>
      <Text
        style={[styles.title, { fontSize: size, color, textShadowColor: 'rgba(238,114,173,0.55)' }]}
      >
        UNTANGLE
      </Text>
      <View style={[styles.badge, { backgroundColor: Brand.secondary }]}>
        <Text style={[styles.badgeText, { fontSize: compact ? 14 : 20 }]}>3D</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 2 },
  title: {
    ...Typography.display,
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 0,
  },
  badge: { paddingHorizontal: 16, paddingVertical: 2, borderRadius: 14, marginTop: -4 },
  badgeText: { ...Typography.title, color: '#fff', letterSpacing: 4 },
  bubble: {
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  shine: { position: 'absolute', borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.7)' },
});
