import { Trophy } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACHIEVEMENTS } from '../../constants/achievements';
import { Brand } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { useProgressStore } from '../../store/progressStore';

/** Slides in when new achievements are unlocked. Mounted once at the app root. */
export function AchievementToast() {
  const insets = useSafeAreaInsets();
  const queue = useProgressStore((s) => s.newUnlocks);
  const clear = useProgressStore((s) => s.clearNewUnlocks);
  const [currentId, setCurrentId] = useState<string | null>(null);

  useEffect(() => {
    if (currentId || queue.length === 0) return;
    setCurrentId(queue[0]);
    const timer = setTimeout(() => {
      setCurrentId(null);
      clear();
    }, 3200);
    return () => clearTimeout(timer);
  }, [queue, currentId, clear]);

  const def = ACHIEVEMENTS.find((a) => a.id === currentId);
  if (!def) return null;
  return (
    <Animated.View
      entering={FadeInUp.springify()}
      exiting={FadeOutUp}
      style={[styles.toast, { top: insets.top + 8 }]}
      pointerEvents="none"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.icon}>
        <Trophy size={22} color="#4A3600" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{def.title}</Text>
        <Text style={styles.sub}>
          {def.description} · +{def.reward}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    width: '92%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 20,
    backgroundColor: '#262245',
    borderWidth: 2,
    borderColor: Brand.accent,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: Brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...Typography.subheading, color: '#fff' },
  sub: { ...Typography.caption, color: '#C8C2EA' },
});
