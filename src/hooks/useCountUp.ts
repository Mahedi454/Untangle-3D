import { useEffect, useState } from 'react';
import {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

/** Animates an integer from 0 to `target` using Reanimated. Returns the current value. */
export function useCountUp(target: number, duration = 1100, delay = 0): number {
  const progress = useSharedValue(0);
  const [value, setValue] = useState(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withDelay(
      delay,
      withTiming(target, { duration, easing: Easing.out(Easing.cubic) }),
    );
  }, [target, duration, delay, progress]);

  useAnimatedReaction(
    () => Math.round(progress.value),
    (current, previous) => {
      if (current !== previous) runOnJS(setValue)(current);
    },
  );

  return value;
}
