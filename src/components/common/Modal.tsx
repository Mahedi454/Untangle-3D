import type { ReactNode } from 'react';
import {
  Modal as RNModal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { Radius } from '../../constants/spacing';
import { useTheme } from '../../hooks/useGame';

interface Props {
  visible: boolean;
  children: ReactNode;
  /** Called on Android back / backdrop tap when `dismissable`. */
  onRequestClose?: () => void;
  dismissable?: boolean;
  /** Decorative layer rendered above the card (e.g. confetti). Never intercepts touches. */
  overlay?: ReactNode;
  /** Wider card (landscape screens, grids). */
  wide?: boolean;
  /** Always use the dark panel (screens whose content is written in light colours). */
  dark?: boolean;
}

/** Animated modal dialog with a dimmed backdrop. */
export function Modal({
  visible,
  children,
  onRequestClose,
  dismissable = true,
  overlay,
  wide,
  dark,
}: Props) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  return (
    <RNModal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (dismissable) onRequestClose?.();
      }}
    >
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(150)}
        style={styles.backdrop}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismissable ? onRequestClose : undefined}
        />
        <Animated.View
          entering={ZoomIn.springify().damping(14).stiffness(180)}
          exiting={ZoomOut.duration(150)}
          style={[
            styles.card,
            wide && styles.wide,
            {
              backgroundColor: dark ? '#1B2140' : theme.surfaceStrong,
              borderColor: dark ? 'rgba(255,255,255,0.18)' : theme.border,
              shadowColor: theme.shadow,
            },
          ]}
        >
          <ScrollView
            style={{ maxHeight: height - 80 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </Animated.View>
        {overlay ? (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {overlay}
          </View>
        ) : null}
      </Animated.View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23,21,43,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  wide: { maxWidth: 760 },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: Radius.xl + 4,
    borderWidth: 1,
    padding: 22,
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
});
