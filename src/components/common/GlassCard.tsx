import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Radius } from '../../constants/spacing';
import { useTheme } from '../../hooks/useGame';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Optional two-colour gradient background (colourful cards). */
  gradient?: readonly [string, string];
  padding?: number;
}

/** Rounded translucent card with soft shadow. */
export function GlassCard({ children, style, gradient, padding = 16 }: Props) {
  const theme = useTheme();
  const base = [
    styles.card,
    { shadowColor: theme.shadow, borderColor: theme.border, padding },
    style,
  ];
  if (gradient) {
    return (
      <LinearGradient
        colors={[gradient[0], gradient[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={base}
      >
        <View style={styles.sheen} pointerEvents="none" />
        {children}
      </LinearGradient>
    );
  }
  return <View style={[base, { backgroundColor: theme.surfaceStrong }]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    overflow: 'hidden',
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
});
