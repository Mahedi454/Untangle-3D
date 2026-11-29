import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Brand } from '../../constants/colors';
import { useTheme } from '../../hooks/useGame';

interface Props {
  /** 0..1 */
  progress: number;
  height?: number;
  colors?: readonly [string, string];
  style?: StyleProp<ViewStyle>;
}

export function ProgressBar({
  progress,
  height = 12,
  colors = [Brand.secondary, Brand.primary],
  style,
}: Props) {
  const theme = useTheme();
  const value = useSharedValue(0);
  useEffect(() => {
    value.value = withTiming(Math.min(1, Math.max(0, progress)), {
      duration: 600,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, value]);
  const fill = useAnimatedStyle(() => ({ width: `${value.value * 100}%` }));
  return (
    <View
      style={[
        styles.track,
        { height, borderRadius: height / 2, backgroundColor: theme.boardGrid },
        style,
      ]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
    >
      <Animated.View style={[{ height, borderRadius: height / 2, overflow: 'hidden' }, fill]}>
        <LinearGradient
          colors={[colors[0], colors[1]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden', alignSelf: 'stretch' },
});
