import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { memo, useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { CoinBadge } from '../components/common/CoinBadge';
import { PressableScale } from '../components/common/PressableScale';
import { ProgressBar } from '../components/common/ProgressBar';
import { StarRating } from '../components/common/StarRating';
import { AppHeader } from '../components/layout/AppHeader';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import { DIFFICULTY_BANDS, TOTAL_LEVELS, type DifficultyBand } from '../constants/levels';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { useSound } from '../hooks/useSound';

interface TileProps {
  level: number;
  color: string;
  locked: boolean;
  current: boolean;
  stars: number;
  size: number;
  onPress: (level: number) => void;
}

const LevelTile = memo(function LevelTile({
  level,
  color,
  locked,
  current,
  stars,
  size,
  onPress,
}: TileProps) {
  const theme = useTheme();
  const { click } = useSound();
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!current) return;
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 800, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 800 }),
      ),
      -1,
    );
  }, [current, pulse]);
  const ring = useAnimatedStyle(() => ({
    opacity: 0.35 + pulse.value * 0.65,
    transform: [{ scale: 1 + pulse.value * 0.06 }],
  }));

  return (
    <PressableScale
      style={{ width: size, height: size }}
      disabled={locked}
      accessibilityRole="button"
      accessibilityLabel={locked ? `Level ${level} locked` : `Level ${level}, ${stars} stars`}
      accessibilityState={{ disabled: locked }}
      onPress={() => {
        click();
        onPress(level);
      }}
    >
      {current ? (
        <Animated.View style={[styles.ring, { borderColor: Brand.accent }, ring]} />
      ) : null}
      <View
        style={[
          styles.tile,
          {
            backgroundColor: locked ? theme.surface : color,
            borderColor: locked ? theme.border : 'rgba(255,255,255,0.5)',
            borderBottomColor: locked ? theme.border : 'rgba(0,0,0,0.22)',
          },
        ]}
      >
        {locked ? (
          <Lock size={20} color={theme.textMuted} />
        ) : (
          <>
            <Text style={styles.tileNumber}>{level}</Text>
            <StarRating stars={stars} size={11} />
          </>
        )}
      </View>
    </PressableScale>
  );
});

function Section({
  band,
  unlocked,
  current,
  completed,
  size,
  onPlay,
}: {
  band: DifficultyBand;
  unlocked: number;
  current: number;
  completed: Record<string, { stars: number }>;
  size: number;
  onPlay: (level: number) => void;
}) {
  const t = useT();
  const theme = useTheme();
  const levels = Array.from(
    { length: band.lastLevel - band.firstLevel + 1 },
    (_, i) => band.firstLevel + i,
  );
  const done = levels.filter((l) => completed[String(l)]).length;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={[styles.dot, { backgroundColor: band.color }]} />
        <Text style={[styles.sectionTitle, { color: theme.text }]}>{t(band.id)}</Text>
        <Text style={[styles.sectionMeta, { color: theme.textMuted }]}>
          {band.firstLevel}–{band.lastLevel} · {done}/{levels.length}
        </Text>
      </View>
      <View style={styles.grid}>
        {levels.map((l) => (
          <LevelTile
            key={l}
            level={l}
            color={band.color}
            locked={l > unlocked}
            current={l === current}
            stars={completed[String(l)]?.stars ?? 0}
            size={size}
            onPress={onPlay}
          />
        ))}
      </View>
    </View>
  );
}

export default function LevelScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const progress = useGameProgress();
  const { width } = useWindowDimensions();
  const tile = Math.floor((width - 32 - GAP * (COLUMNS - 1)) / COLUMNS);

  const play = (level: number) =>
    router.push({ pathname: '/game/[mode]', params: { mode: 'level', level: String(level) } });

  return (
    <Screen>
      <AppHeader title={t('selectLevel')} right={<CoinBadge amount={progress.coins} />} />
      <View
        style={[
          styles.overview,
          { backgroundColor: theme.surfaceStrong, borderColor: theme.border },
        ]}
      >
        <View style={styles.overviewRow}>
          <Text style={[styles.overviewTitle, { color: theme.text }]}>{t('progress')}</Text>
          <Text style={[styles.overviewValue, { color: theme.textMuted }]}>
            {progress.completedLevels}/{TOTAL_LEVELS} · {progress.stars}/{progress.maxStars}★
          </Text>
        </View>
        <ProgressBar progress={progress.completion} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {DIFFICULTY_BANDS.map((band) => (
          <Section
            key={band.id}
            band={band}
            unlocked={progress.unlockedLevel}
            current={progress.currentLevel}
            completed={progress.completed}
            size={tile}
            onPlay={play}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}

const COLUMNS = 4;
const GAP = 10;

const styles = StyleSheet.create({
  overview: { borderRadius: 20, borderWidth: 1, padding: 14, gap: 10, marginBottom: 8 },
  overviewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overviewTitle: { ...Typography.subheading },
  overviewValue: { ...Typography.body },
  scroll: { paddingBottom: 24, gap: 18, paddingTop: 8 },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  sectionTitle: { ...Typography.heading },
  sectionMeta: { ...Typography.caption, marginLeft: 'auto' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, justifyContent: 'flex-start' },
  tile: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tileNumber: { color: '#fff', fontSize: 22, fontWeight: '900' },
  ring: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 22,
    borderWidth: 3,
  },
});
