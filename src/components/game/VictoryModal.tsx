import {
  Clock,
  Footprints,
  Gem,
  Heart,
  Home,
  RotateCcw,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Brand, Gradients } from '../../constants/colors';
import { NODE_COLORS } from '../../constants/gameConfig';
import { TOTAL_LEVELS } from '../../constants/levels';
import { Typography } from '../../constants/typography';
import { useCountUp } from '../../hooks/useCountUp';
import { useT } from '../../hooks/useGame';
import { useGameStore } from '../../store/gameStore';
import { formatNumber, formatTime } from '../../utils/formatting';
import { CoinIcon } from '../common/CoinBadge';
import { CustomButton } from '../common/CustomButton';
import { Modal } from '../common/Modal';
import { StarRating } from '../common/StarRating';
import { BattleResultLine } from './BattleBanner';

interface Props {
  onNextLevel: () => void;
  onExit: () => void;
}

function ConfettiPiece({ index, width, height }: { index: number; width: number; height: number }) {
  const p = useSharedValue(0);
  const spec = useMemo(() => {
    const r = (n: number) => {
      const x = Math.sin(index * 12.9898 + n * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    return {
      left: r(1) * width,
      size: 7 + r(2) * 9,
      color: NODE_COLORS[index % NODE_COLORS.length],
      delay: r(3) * 700,
      duration: 1800 + r(4) * 1600,
      sway: (r(5) - 0.5) * 120,
      spin: (r(6) > 0.5 ? 1 : -1) * (360 + r(7) * 540),
      round: r(8) > 0.6,
    };
  }, [index, width]);

  useEffect(() => {
    p.value = withDelay(
      spec.delay,
      withRepeat(withTiming(1, { duration: spec.duration, easing: Easing.in(Easing.quad) }), -1),
    );
  }, [p, spec]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - Math.max(0, p.value - 0.85) / 0.15,
    transform: [
      { translateX: Math.sin(p.value * 6) * spec.sway * 0.4 },
      { translateY: -20 + p.value * (height + 40) },
      { rotate: `${p.value * spec.spin}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: spec.left,
          top: 0,
          width: spec.size,
          height: spec.round ? spec.size : spec.size * 1.6,
          borderRadius: spec.round ? spec.size / 2 : 2,
          backgroundColor: spec.color,
        },
        style,
      ]}
    />
  );
}

export function Confetti({ count = 36 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <ConfettiPiece key={i} index={i} width={width} height={height} />
      ))}
    </View>
  );
}

const INK = '#FFFFFF';
const MUTED = '#B7C1DC';

function StatRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View style={styles.statRow}>
      <View style={styles.statLeft}>
        {icon}
        <Text style={[styles.statLabel, { color: MUTED }]}>{label}</Text>
      </View>
      <Text style={[styles.statValue, { color: INK }]}>{value}</Text>
    </View>
  );
}

/** A small rounded tile: icon, big value, caption. */
function StatTile({
  icon,
  label,
  value,
  tint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tint: string;
}) {
  return (
    <View style={[styles.tile, { backgroundColor: `${tint}22`, borderColor: `${tint}55` }]}>
      <View style={styles.tileIcon}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.tileValue, { color: INK }]} numberOfLines={1}>
          {value}
        </Text>
        <Text style={[styles.tileLabel, { color: MUTED }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </View>
  );
}

/** Shown when a round is solved. */
export function VictoryModal({ onNextLevel, onExit }: Props) {
  const t = useT();
  const status = useGameStore((s) => s.status);
  const summary = useGameStore((s) => s.summary);
  const mode = useGameStore((s) => s.mode);
  const level = useGameStore((s) => s.level);
  const endless = useGameStore((s) => s.endless);
  const restart = useGameStore((s) => s.restart);
  const nextEndlessRound = useGameStore((s) => s.nextEndlessRound);
  const visible = status === 'won' && summary !== null;
  const score = useCountUp(visible ? summary.score : 0, 1200, 500);

  if (!visible) return <Modal visible={false}>{null}</Modal>;

  const hasNext = mode === 'level' && level < TOTAL_LEVELS;
  return (
    <Modal visible dark dismissable={false} overlay={<Confetti />}>
      <View style={styles.center}>
        <LinearGradient colors={[...Gradients.coin]} style={styles.crown}>
          <Trophy size={34} color="#4A3600" fill="#FFF1C9" />
        </LinearGradient>
        <Text style={[styles.title, { color: INK }]}>{t('victory')}</Text>
        <Text style={[styles.sub, { color: MUTED }]}>
          {mode === 'endless'
            ? `${t('round')} ${endless.round}`
            : mode === 'daily'
              ? t('dailyChallenge')
              : `${t('level')} ${level}`}
        </Text>
        <View style={{ marginVertical: 10 }}>
          <StarRating stars={summary.stars} size={50} animate />
        </View>
        <Text style={[styles.score, { color: Brand.accent }]}>{formatNumber(score)}</Text>
        <Text style={[styles.sub, { color: MUTED }]}>
          {t('score')}
          {summary.streakBonus > 0
            ? `  (+${formatNumber(summary.streakBonus)} ${t('streak')})`
            : ''}
        </Text>
        {summary.isNewBest ? (
          <View style={styles.newBest}>
            <Text style={styles.newBestText}>{t('newBest')}</Text>
          </View>
        ) : null}
        <BattleResultLine />
        <View style={styles.tiles}>
          <StatTile
            tint={Brand.cyan}
            icon={<Clock size={20} color={Brand.cyan} />}
            label={t('time')}
            value={formatTime(summary.timeSeconds)}
          />
          <StatTile
            tint={Brand.blue}
            icon={<Footprints size={20} color={Brand.blue} />}
            label={t('moves')}
            value={String(summary.moves)}
          />
          <StatTile
            tint={Brand.accent}
            icon={<CoinIcon size={20} />}
            label={t('coinsEarned')}
            value={`+${summary.coins}`}
          />
          <StatTile
            tint={Brand.primary}
            icon={<Zap size={20} color="#9C86FF" />}
            label="XP"
            value={`+${summary.xp}`}
          />
          {summary.gems > 0 ? (
            <StatTile
              tint={Brand.cyan}
              icon={<Gem size={20} color={Brand.cyan} />}
              label={t('gems')}
              value={`+${summary.gems}`}
            />
          ) : null}
        </View>
        {summary.newPlayerLevel ? (
          <LinearGradient
            colors={[...Gradients.premium]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.levelUp}
          >
            <Text style={styles.levelUpText}>
              {t('levelUp')} · {t('playerLevel')} {summary.newPlayerLevel}
            </Text>
          </LinearGradient>
        ) : null}
        <View style={styles.buttons}>
          {mode === 'endless' ? (
            <CustomButton
              label={t('nextRound')}
              variant="success"
              size="lg"
              fullWidth
              onPress={nextEndlessRound}
            />
          ) : hasNext ? (
            <CustomButton
              label={t('next')}
              variant="success"
              size="lg"
              fullWidth
              onPress={onNextLevel}
            />
          ) : null}
          <View style={styles.row}>
            {mode !== 'endless' ? (
              <CustomButton
                label={t('replay')}
                variant="primary"
                style={styles.flex}
                icon={<RotateCcw size={18} color="#fff" />}
                onPress={restart}
              />
            ) : null}
            <CustomButton
              label={t('menu')}
              variant="secondary"
              style={styles.flex}
              icon={<Home size={18} color="#fff" />}
              onPress={onExit}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Endless mode: time ran out (lose a life) or game over. */
export function DefeatModal({ onExit }: { onExit: () => void }) {
  const t = useT();
  const status = useGameStore((s) => s.status);
  const mode = useGameStore((s) => s.mode);
  const endless = useGameStore((s) => s.endless);
  const level = useGameStore((s) => s.level);
  const retry = useGameStore((s) => s.retryEndlessRound);
  const restart = useGameStore((s) => s.restart);
  const visible = status === 'lost';
  const score = useCountUp(visible ? endless.score : 0, 900, 200);
  if (!visible) return <Modal visible={false}>{null}</Modal>;

  if (mode !== 'endless') {
    return (
      <Modal visible dark dismissable={false}>
        <View style={styles.center}>
          <Timer size={34} color={Brand.danger} />
          <Text style={[styles.title, { color: Brand.danger }]}>{t('timeUp')}</Text>
          <BattleResultLine />
          <Text style={[styles.sub, { color: MUTED }]}>
            {mode === 'daily' ? t('dailyChallenge') : `${t('level')} ${level}`}
          </Text>
          <View style={styles.buttons}>
            <CustomButton
              label={t('retry')}
              variant="success"
              size="lg"
              fullWidth
              icon={<RotateCcw size={20} color="#fff" />}
              onPress={restart}
            />
            <CustomButton
              label={t('menu')}
              variant="secondary"
              fullWidth
              icon={<Home size={18} color="#fff" />}
              onPress={onExit}
            />
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible dark dismissable={false}>
      <View style={styles.center}>
        <Text style={[styles.title, { color: endless.over ? Brand.danger : INK }]}>
          {endless.over ? t('gameOver') : t('timeUp')}
        </Text>
        {!endless.over ? (
          <View style={styles.hearts}>
            {Array.from({ length: 3 }, (_, i) => (
              <Heart
                key={i}
                size={30}
                color={Brand.danger}
                fill={i < endless.lives ? Brand.danger : 'transparent'}
                opacity={i < endless.lives ? 1 : 0.35}
              />
            ))}
          </View>
        ) : null}
        <Text style={[styles.score, { color: Brand.primary, marginTop: 10 }]}>
          {formatNumber(score)}
        </Text>
        <Text style={[styles.sub, { color: MUTED }]}>{t('score')}</Text>
        {endless.over && endless.isNewHighScore ? (
          <View style={styles.newBest}>
            <Text style={styles.newBestText}>{t('newBest')}</Text>
          </View>
        ) : null}
        <View style={[styles.stats, { borderColor: 'rgba(255,255,255,0.18)' }]}>
          <StatRow icon={null} label={t('round')} value={String(endless.round)} />
          <StatRow icon={null} label={t('longestStreak')} value={String(endless.bestStreak)} />
        </View>
        <View style={styles.buttons}>
          <CustomButton
            label={t('retry')}
            variant={endless.over ? 'success' : 'primary'}
            size="lg"
            fullWidth
            icon={<RotateCcw size={20} color="#fff" />}
            onPress={retry}
          />
          <CustomButton
            label={t('menu')}
            variant="secondary"
            fullWidth
            icon={<Home size={18} color="#fff" />}
            onPress={onExit}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 2 },
  title: { ...Typography.title, textAlign: 'center' },
  sub: { ...Typography.subheading },
  score: { ...Typography.display, fontSize: 48, fontVariant: ['tabular-nums'] },
  levelUp: {
    marginTop: 12,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
  },
  levelUpText: { ...Typography.subheading, color: '#fff' },
  newBest: {
    marginTop: 6,
    backgroundColor: Brand.accent,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
  },
  newBestText: { ...Typography.caption, color: '#4A3600', fontSize: 13 },
  stats: { alignSelf: 'stretch', marginTop: 16, borderTopWidth: 1, paddingTop: 12, gap: 10 },
  crown: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.85)',
    shadowColor: '#FFC857',
    shadowOpacity: 0.6,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  tiles: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  tile: {
    width: '48.5%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tileIcon: { width: 24, alignItems: 'center' },
  tileValue: { ...Typography.heading },
  tileLabel: { ...Typography.caption },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statLabel: { ...Typography.body },
  statValue: { ...Typography.subheading },
  buttons: { alignSelf: 'stretch', gap: 10, marginTop: 18 },
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  hearts: { flexDirection: 'row', gap: 6, marginTop: 8 },
});
