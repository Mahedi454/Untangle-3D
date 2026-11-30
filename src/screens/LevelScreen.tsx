import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Fonts } from '../constants/typography';
import { Check, Clock, Lock, Play } from 'lucide-react-native';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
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
import { StarRating } from '../components/common/StarRating';
import { AppHeader } from '../components/layout/AppHeader';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import { DIFFICULTY_BANDS, getBandForLevel, type DifficultyBand } from '../constants/levels';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { useSound } from '../hooks/useSound';
import { formatTime } from '../utils/formatting';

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

const PORTRAIT_COLUMNS = 4;
const LANDSCAPE_COLUMNS = 8;
const GAP = 10;

interface TierStats {
  band: DifficultyBand;
  total: number;
  done: number;
  stars: number;
  /** The player can play at least the first level of this tier. */
  open: boolean;
  status: TierStatus;
}

type TierStatus = 'locked' | 'ready' | 'active' | 'done';

export default function LevelScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const { click } = useSound();
  const progress = useGameProgress();
  const { width, height } = useWindowDimensions();
  const COLUMNS = width > height ? LANDSCAPE_COLUMNS : PORTRAIT_COLUMNS;
  const tile = Math.floor((Math.min(width, 860) - 32 - GAP * (COLUMNS - 1)) / COLUMNS);
  const rowHeight = tile + GAP;

  const [tierId, setTierId] = useState(() => getBandForLevel(progress.currentLevel).id);

  const tiers = useMemo<TierStats[]>(
    () =>
      DIFFICULTY_BANDS.map((band) => {
        let done = 0;
        let stars = 0;
        for (let l = band.firstLevel; l <= band.lastLevel; l++) {
          const r = progress.completed[String(l)];
          if (r) {
            done++;
            stars += r.stars;
          }
        }
        const total = band.lastLevel - band.firstLevel + 1;
        const open = band.firstLevel <= progress.unlockedLevel;
        const status: TierStatus = !open
          ? 'locked'
          : done >= total
            ? 'done'
            : done > 0 || progress.currentLevel >= band.firstLevel
              ? 'active'
              : 'ready';
        return { band, total, done, stars, open, status };
      }),
    [progress.completed, progress.unlockedLevel, progress.currentLevel],
  );
  const active = tiers.find((x) => x.band.id === tierId) ?? tiers[0];
  const band = active.band;

  const rows = useMemo(() => {
    const out: number[][] = [];
    for (let first = band.firstLevel; first <= band.lastLevel; first += COLUMNS) {
      const levels: number[] = [];
      for (let l = first; l < first + COLUMNS && l <= band.lastLevel; l++) levels.push(l);
      out.push(levels);
    }
    return out;
  }, [band, COLUMNS]);

  // Open the list near the current level when it is in this tier.
  const initialIndex = useMemo(() => {
    const idx = rows.findIndex((r) => r.includes(progress.currentLevel));
    return idx < 0 ? 0 : Math.max(0, idx - 1);
  }, [rows, progress.currentLevel]);

  const play = useCallback(
    (level: number) =>
      router.push({ pathname: '/game/[mode]', params: { mode: 'level', level: String(level) } }),
    [router],
  );

  const renderRow = useCallback(
    ({ item }: { item: number[] }) => (
      <View style={[styles.row, { height: rowHeight }]}>
        {item.map((l) => (
          <LevelTile
            key={l}
            level={l}
            color={band.color}
            locked={l > progress.unlockedLevel}
            current={l === progress.currentLevel}
            stars={progress.completed[String(l)]?.stars ?? 0}
            size={tile}
            onPress={play}
          />
        ))}
      </View>
    ),
    [
      band.color,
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
      <AppHeader title={t('selectLevel')} right={<CoinBadge amount={progress.coins} compact />} />

      <View style={styles.tierWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tierRow}
        >
          {tiers.map((x) => {
            const selected = x.band.id === tierId;
            return (
              <PressableScale
                key={x.band.id}
                onPress={() => {
                  click();
                  setTierId(x.band.id);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={`${t(x.band.id)} ${x.done}/${x.total}`}
                pressedScale={0.96}
                style={[
                  styles.tier,
                  { borderBottomColor: x.band.color, backgroundColor: theme.surfaceStrong },
                  selected && { backgroundColor: x.band.color, borderColor: '#fff' },
                  !x.open && !selected && styles.tierLocked,
                ]}
              >
                <View style={styles.tierTop}>
                  <Text
                    style={[styles.tierName, { color: selected ? '#fff' : theme.text }]}
                    numberOfLines={1}
                  >
                    {t(x.band.id)}
                  </Text>
                  {x.status === 'locked' ? (
                    <Lock size={13} color={selected ? '#fff' : theme.textMuted} />
                  ) : x.status === 'done' ? (
                    <Check size={14} color={selected ? '#fff' : Brand.success} strokeWidth={3.5} />
                  ) : x.status === 'active' ? (
                    <Play
                      size={11}
                      color={selected ? '#fff' : x.band.color}
                      fill={selected ? '#fff' : x.band.color}
                    />
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.tierCount,
                    { color: selected ? 'rgba(255,255,255,0.9)' : theme.textMuted },
                  ]}
                >
                  {x.done}/{x.total}
                </Text>
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>

      <LinearGradient
        colors={[band.color, `${band.color}CC`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.summary}
      >
        <View style={styles.summaryTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryTitle}>{t(band.id)}</Text>
            <Text style={styles.summarySub}>
              {t('level')} {band.firstLevel}–{band.lastLevel}
            </Text>
          </View>
          <View style={styles.timePill}>
            <Clock size={14} color="#fff" />
            <Text style={styles.timeText}>{formatTime(band.timeLimit)}</Text>
          </View>
        </View>
        <View style={styles.statusPill}>
          {active.status === 'done' ? (
            <Check size={15} color="#fff" strokeWidth={3.5} />
          ) : active.status === 'locked' ? (
            <Lock size={14} color="#fff" />
          ) : (
            <Play size={12} color="#fff" fill="#fff" />
          )}
          <Text style={styles.statusText}>
            {t(
              active.status === 'done'
                ? 'tierDone'
                : active.status === 'locked'
                  ? 'tierLockedShort'
                  : active.status === 'active'
                    ? 'tierActive'
                    : 'tierReady',
            )}
          </Text>
        </View>
        <View style={styles.track}>
          <View
            style={[styles.fill, { width: `${Math.round((active.done / active.total) * 100)}%` }]}
          />
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summarySub}>
            {active.done}/{active.total}
          </Text>
          <Text style={styles.summarySub}>
            {active.stars}/{active.total * 3} ★
          </Text>
        </View>
        {active.status === 'locked' ? (
          <Text style={[styles.summarySub, styles.lockNote]}>{t('tierLocked')}</Text>
        ) : null}
      </LinearGradient>

      <FlatList
        key={`${band.id}-${COLUMNS}`}
        data={rows}
        keyExtractor={(r) => String(r[0])}
        renderItem={renderRow}
        getItemLayout={(_, index) => ({ length: rowHeight, offset: rowHeight * index, index })}
        initialScrollIndex={initialIndex}
        initialNumToRender={12}
        windowSize={9}
        maxToRenderPerBatch={10}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tierWrap: { marginHorizontal: -4, marginBottom: 8 },
  tierRow: { gap: 8, paddingHorizontal: 4, paddingBottom: 4 },
  tier: {
    minWidth: 92,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    borderBottomWidth: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 2,
  },
  tierLocked: { opacity: 0.6 },
  tierTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tierName: { ...Typography.subheading, fontSize: 15 },
  tierCount: { ...Typography.caption },
  summary: { borderRadius: 22, padding: 14, gap: 10, marginBottom: 10 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryTitle: { ...Typography.title, color: '#fff' },
  summarySub: { ...Typography.caption, color: 'rgba(255,255,255,0.92)', fontSize: 13 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  lockNote: { flexShrink: 1, textAlign: 'left' },
  statusPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusText: { ...Typography.subheading, color: '#fff', fontSize: 14 },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(0,0,0,0.25)',
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 5, backgroundColor: '#fff' },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.22)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  timeText: { ...Typography.subheading, color: '#fff', fontSize: 14 },
  scroll: { paddingBottom: 24 },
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
