import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/useGame';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Reserve space at the bottom (e.g. for the bottom navigation). */
  bottomInset?: boolean;
  /** Use the whole width (the game board layout); otherwise content is centred and capped. */
  fullWidth?: boolean;
}

/** Gradient screen background that respects the safe area and theme. */
export function Screen({ children, style, bottomInset = true, fullWidth = false }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={[...theme.backgroundGradient]} style={styles.root}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <View style={[styles.blob, styles.blobA]} pointerEvents="none" />
      <View style={[styles.blob, styles.blobB]} pointerEvents="none" />
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + 8,
            paddingBottom: bottomInset ? insets.bottom + 8 : 0,
            paddingLeft: Math.max(16, insets.left),
            paddingRight: Math.max(16, insets.right),
          },
          !fullWidth && styles.capped,
          style,
        ]}
      >
        {children}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 },
  capped: { width: '100%', maxWidth: 860, alignSelf: 'center' },
  blob: { position: 'absolute', borderRadius: 999, opacity: 0.16 },
  blobA: { width: 280, height: 280, backgroundColor: '#7653DC', top: -90, right: -90 },
  blobB: { width: 240, height: 240, backgroundColor: '#EE72AD', bottom: -80, left: -80 },
});
