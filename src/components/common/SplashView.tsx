import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Brand, darkTheme } from '../../constants/colors';
import { Fonts, Typography } from '../../constants/typography';
import { UntangleAnimation } from './UntangleAnimation';
import { LoadingDots } from './LoadingScreen';

/** Animated splash: soft glows, tangled lines that untangle, wordmark and a loading indicator. */
export function SplashView({ label = 'Loading…' }: { label?: string }) {
  const { width, height } = useWindowDimensions();
  const art = Math.min(width * 0.8, height * 0.5, 340);
  return (
    <LinearGradient colors={[...darkTheme.backgroundGradient]} style={styles.root}>
      <View style={[styles.glow, styles.glowA]} />
      <View style={[styles.glow, styles.glowB]} />
      <Animated.View entering={FadeIn.duration(500)} style={styles.art}>
        <UntangleAnimation size={art} />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(300).duration(600)} style={styles.brand}>
        <Text style={styles.title}>UNTANGLE</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>3D</Text>
        </View>
      </Animated.View>
      <View style={styles.loader}>
        <LoadingDots />
        <Text style={styles.label}>{label}</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  glow: { position: 'absolute', borderRadius: 999 },
  glowA: {
    width: 360,
    height: 360,
    backgroundColor: Brand.primary,
    opacity: 0.22,
    top: -80,
    right: -120,
  },
  glowB: {
    width: 320,
    height: 320,
    backgroundColor: Brand.blue,
    opacity: 0.16,
    bottom: -60,
    left: -110,
  },
  art: { marginBottom: 4 },
  brand: { alignItems: 'center', gap: 8 },
  title: { ...Typography.display, color: '#fff', fontSize: 44 },
  badge: {
    backgroundColor: Brand.secondary,
    paddingHorizontal: 18,
    paddingVertical: 2,
    borderRadius: 14,
  },
  badgeText: { fontFamily: Fonts.headingExtra, color: '#fff', fontSize: 20, letterSpacing: 4 },
  loader: { position: 'absolute', bottom: 70, alignItems: 'center', gap: 10 },
  label: { ...Typography.body, color: darkTheme.textMuted },
});
