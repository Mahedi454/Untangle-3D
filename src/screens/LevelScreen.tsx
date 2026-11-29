import { useRouter } from 'expo-router';
import { Fonts } from '../constants/typography';
import { Lock } from 'lucide-react-native';
import { memo, useCallback, useEffect, useMemo } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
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

const COLUMNS = 4;
const GAP = 10;
const HEADER_HEIGHT = 44;

type Item =
  | { type: 'header'; key: string; band: DifficultyBand; done: number; total: number }
  | { type: 'row'; key: string; band: DifficultyBand; levels: number[] };

/** Flattens the difficulty bands into virtualised list items (headers + rows of tiles). */
function buildItems(completed: Record<string, { stars: number }>): Item[] {
  const items: Item[] = [];
  for (const band of DIFFICULTY_BANDS) {
    let done = 0;
    for (let l = band.firstLevel; l <= band.lastLevel; l++) if (completed[String(l)]) done++;
    items.push({
      type: 'header',
      key: `h-${band.id}`,
      band,
      done,
      total: band.lastLevel - band.firstLevel + 1,
    });
    for (let first = band.firstLevel; first <= band.lastLevel; first += COLUMNS) {
      const levels: number[] = [];
      for (let l = first; l < first + COLUMNS && l <= band.lastLevel; l++) levels.push(l);
      items.push({ type: 'row', key: `r-${first}`, band, levels });
    }
  }
  return items;
}

export default function LevelScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const progress = useGameProgress();
  const { width } = useWindowDimensions();
  const tile = Math.floor((width - 32 - GAP * (COLUMNS - 1)) / COLUMNS);
  const rowHeight = tile + GAP;

  const items = useMemo(() => buildItems(progress.completed), [progress.completed]);
  const layout = useMemo(() => {
    let offset = 0;
    return items.map((item) => {
      const length = item.type === 'header' ? HEADER_HEIGHT : rowHeight;
      const entry = { length, offset };
      offset += length;
      return entry;
    });
  }, [items, rowHeight]);

  // Start the list near the player's current level (levels go up to 1000).
  const initialIndex = useMemo(() => {
    const idx = items.findIndex(
      (i) => i.type === 'row' && i.levels.includes(progress.currentLevel),
    );
    return Math.max(0, idx - 2);
  }, [items, progress.currentLevel]);

  const play = useCallback(
    (level: number) =>
      router.push({ pathname: '/game/[mode]', params: { mode: 'level', level: String(level) } }),
    [router],
  );

  const renderItem = useCallback(
    ({ item }: { item: Item }) => {
      if (item.type === 'header') {
        return (
          <View style={[styles.sectionHeader, { height: HEADER_HEIGHT }]}>
            <View style={[styles.dot, { backgroundColor: item.band.color }]} />
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t(item.band.id)}</Text>
            <Text style={[styles.sectionMeta, { color: theme.textMuted }]}>
              {item.band.firstLevel}–{item.band.lastLevel} · {item.done}/{item.total}
            </Text>
          </View>
        );
      }
      return (
        <View style={[styles.row, { height: rowHeight }]}>
          {item.levels.map((l) => (
            <LevelTile
              key={l}
              level={l}
              color={item.band.color}
              locked={l > progress.unlockedLevel}
              current={l === progress.currentLevel}
              stars={progress.completed[String(l)]?.stars ?? 0}
              size={tile}
              onPress={play}
            />
          ))}
        </View>
      );
    },
    [
      theme,
      t,
      rowHeight,
      tile,
      progress.unlockedLevel,
      progress.currentLevel,
      progress.completed,
      play,
    ],
  );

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
      <FlatList
        data={items}
        keyExtractor={(i) => i.key}
        renderItem={renderItem}
        getItemLayout={(_, index) => ({ ...layout[index], index })}
        initialScrollIndex={initialIndex}
        initialNumToRender={14}
        windowSize={9}
        maxToRenderPerBatch={10}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  overview: { borderRadius: 20, borderWidth: 1, padding: 14, gap: 10, marginBottom: 8 },
  overviewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overviewTitle: { ...Typography.subheading },
  overviewValue: { ...Typography.body },
  scroll: { paddingBottom: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  sectionTitle: { ...Typography.heading },
  sectionMeta: { ...Typography.caption, marginLeft: 'auto' },
  row: { flexDirection: 'row', gap: GAP },
  tile: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tileNumber: { color: '#fff', fontSize: 22, fontFamily: Fonts.headingExtra },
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
