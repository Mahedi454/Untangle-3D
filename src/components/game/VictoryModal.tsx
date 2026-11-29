import {
  Clock,
  Footprints,
  Gem,
  Heart,
  RotateCcw,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react-native';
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
import { Brand } from '../../constants/colors';
import { NODE_COLORS } from '../../constants/gameConfig';
import { TOTAL_LEVELS } from '../../constants/levels';
import { Typography } from '../../constants/typography';
import { useCountUp } from '../../hooks/useCountUp';
import { useT, useTheme } from '../../hooks/useGame';
import { useGameStore } from '../../store/gameStore';
import { formatNumber, formatTime } from '../../utils/formatting';
import { CoinIcon } from '../common/CoinBadge';
import { CustomButton } from '../common/CustomButton';
import { Modal } from '../common/Modal';
import { StarRating } from '../common/StarRating';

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

function StatRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.statRow}>
      <View style={styles.statLeft}>
        {icon}
        <Text style={[styles.statLabel, { color: theme.textMuted }]}>{label}</Text>
      </View>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

/** Shown when a round is solved. */
export function VictoryModal({ onNextLevel, onExit }: Props) {
  const t = useT();
  const theme = useTheme();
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
    <Modal visible dismissable={false} overlay={<Confetti />}>
      <View style={styles.center}>
        <Sparkles color={Brand.accentDark} size={30} />
        <Text style={[styles.title, { color: theme.text }]}>{t('victory')}</Text>
        <Text style={[styles.sub, { color: theme.textMuted }]}>
          {mode === 'endless'
            ? `${t('round')} ${endless.round}`
            : mode === 'daily'
              ? t('dailyChallenge')
              : `${t('level')} ${level}`}
        </Text>
        <View style={{ marginVertical: 14 }}>
          <StarRating stars={summary.stars} size={46} animate />
        </View>
        <Text style={[styles.score, { color: Brand.primary }]}>{formatNumber(score)}</Text>
        <Text style={[styles.sub, { color: theme.textMuted }]}>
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
        <View style={[styles.stats, { borderColor: theme.border }]}>
          <StatRow
            icon={<Clock size={18} color={theme.textMuted} />}
            label={t('time')}
            value={formatTime(summary.timeSeconds)}
          />
          <StatRow
            icon={<Footprints size={18} color={theme.textMuted} />}
            label={t('moves')}
            value={String(summary.moves)}
          />
          <StatRow
            icon={<CoinIcon size={18} />}
            label={t('coinsEarned')}
            value={`+${summary.coins}`}
          />
          <StatRow
            icon={<Zap size={18} color={Brand.blue} />}
            label="XP"
            value={`+${summary.xp}`}
          />
          {summary.gems > 0 ? (
            <StatRow
              icon={<Gem size={18} color={Brand.cyan} />}
              label={t('gems')}
              value={`+${summary.gems}`}
            />
          ) : null}
        </View>
        {summary.newPlayerLevel ? (
          <View style={styles.levelUp}>
            <Text style={styles.levelUpText}>
              {t('levelUp')} · {t('playerLevel')} {summary.newPlayerLevel}
            </Text>
          </View>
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
              variant="ghost"
              ghostColor={theme.textMuted}
              style={styles.flex}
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
  const theme = useTheme();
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
      <Modal visible dismissable={false}>
        <View style={styles.center}>
          <Timer size={34} color={Brand.danger} />
          <Text style={[styles.title, { color: Brand.danger }]}>{t('timeUp')}</Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>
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
              variant="ghost"
              ghostColor={theme.textMuted}
              onPress={onExit}
            />
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible dismissable={false}>
      <View style={styles.center}>
        <Text style={[styles.title, { color: endless.over ? Brand.danger : theme.text }]}>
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
        <Text style={[styles.sub, { color: theme.textMuted }]}>{t('score')}</Text>
        {endless.over && endless.isNewHighScore ? (
          <View style={styles.newBest}>
            <Text style={styles.newBestText}>{t('newBest')}</Text>
          </View>
        ) : null}
        <View style={[styles.stats, { borderColor: theme.border }]}>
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
            variant="ghost"
            ghostColor={theme.textMuted}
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
    backgroundColor: Brand.primary,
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
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statLabel: { ...Typography.body },
  statValue: { ...Typography.subheading },
  buttons: { alignSelf: 'stretch', gap: 10, marginTop: 18 },
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  hearts: { flexDirection: 'row', gap: 6, marginTop: 8 },
});
