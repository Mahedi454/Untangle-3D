import { useRouter } from 'expo-router';
import {
  BarChart3,
  Calendar,
  Clock,
  Footprints,
  Lightbulb,
  Medal,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CoinIcon } from '../components/common/CoinBadge';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { PageBanner } from '../components/common/PageBanner';
import { ProgressBar } from '../components/common/ProgressBar';
import { AppHeader } from '../components/layout/AppHeader';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import { DIFFICULTY_BANDS, TOTAL_LEVELS } from '../constants/levels';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { useProgressStore } from '../store/progressStore';
import { formatNumber, formatPlaytime } from '../utils/formatting';

function Stat({
  label,
  value,
  icon,
  tint,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  tint: string;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: `${tint}1F`, borderColor: `${tint}44` }]}>
      <View style={[styles.statIcon, { backgroundColor: `${tint}33` }]}>{icon}</View>
      <Text
        style={[styles.statValue, { color: theme.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: theme.textMuted }]} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

export default function StatisticsScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const progress = useGameProgress();
  const p = useProgressStore();

  return (
    <Screen>
      <AppHeader title={t('statistics')} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <PageBanner
          colors={['#5B3FE0', '#3E7BFA']}
          icon={<BarChart3 size={28} color="#fff" />}
          headline={`${progress.completedLevels}/${TOTAL_LEVELS}`}
          sub={`${t('levelsCompleted')} · ${progress.stars}★`}
          progress={progress.completedLevels / TOTAL_LEVELS}
        />

        <View style={styles.grid}>
          <Stat
            tint={Brand.cyan}
            icon={<Sparkles size={18} color={Brand.cyan} />}
            label={t('puzzlesSolved')}
            value={formatNumber(p.totalPuzzlesSolved)}
          />
          <Stat
            tint={Brand.blue}
            icon={<Clock size={18} color={Brand.blue} />}
            label={t('playtime')}
            value={formatPlaytime(p.totalPlaytime)}
          />
          <Stat
            tint={Brand.accent}
            icon={<Star size={18} color={Brand.accent} fill={Brand.accent} />}
            label={t('totalStars')}
            value={`${progress.stars}/${progress.maxStars}`}
          />
          <Stat
            tint={Brand.success}
            icon={<Footprints size={18} color={Brand.success} />}
            label={t('totalMoves')}
            value={formatNumber(p.totalMoves)}
          />
          <Stat
            tint={Brand.secondary}
            icon={<Lightbulb size={18} color={Brand.secondary} />}
            label={t('hintsUsed')}
            value={formatNumber(p.hintsUsed)}
          />
          <Stat
            tint={Brand.primary}
            icon={<Medal size={18} color="#9C86FF" />}
            label={t('highScore')}
            value={formatNumber(p.endless.highScore)}
          />
          <Stat
            tint={Brand.accent}
            icon={<Trophy size={18} color={Brand.accent} />}
            label={t('bestRound')}
            value={String(p.endless.bestRound)}
          />
          <Stat
            tint={Brand.danger}
            icon={<Zap size={18} color={Brand.danger} />}
            label={t('longestStreak')}
            value={String(p.endless.longestStreak)}
          />
          <Stat
            tint={Brand.cyan}
            icon={<Calendar size={18} color={Brand.cyan} />}
            label={t('dailyStreak')}
            value={String(p.dailyStreak)}
          />
          <Stat
            tint={Brand.accent}
            icon={<CoinIcon size={18} />}
            label={t('totalCoinsEarned')}
            value={formatNumber(p.totalCoinsEarned)}
          />
        </View>

        <GlassCard style={styles.bands}>
          <Text style={[Typography.heading, { color: theme.text }]}>{t('difficulty')}</Text>
          {DIFFICULTY_BANDS.map((band) => {
            const total = band.lastLevel - band.firstLevel + 1;
            let done = 0;
            let stars = 0;
            for (let l = band.firstLevel; l <= band.lastLevel; l++) {
              const r = p.completed[String(l)];
              if (r) {
                done++;
                stars += r.stars;
              }
            }
            return (
              <View key={band.id} style={styles.bandRow}>
                <View style={styles.bandHeader}>
                  <View style={styles.bandTitle}>
                    <View style={[styles.bandDot, { backgroundColor: band.color }]} />
                    <Text style={[styles.bandName, { color: theme.text }]}>{t(band.id)}</Text>
                  </View>
                  <Text style={[styles.bandMeta, { color: theme.textMuted }]}>
                    {done}/{total} · {stars}★
                  </Text>
                </View>
                <ProgressBar
                  progress={done / total}
                  height={10}
                  colors={[band.color, band.color]}
                />
              </View>
            );
          })}
        </GlassCard>

        <CustomButton
          label={t('leaderboard')}
          variant="primary"
          fullWidth
          onPress={() => router.push('/leaderboard')}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 14, paddingBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: {
    width: '48.4%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 4,
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: { ...Typography.title, fontSize: 24 },
  statLabel: { ...Typography.caption, textAlign: 'center' },
  bands: { gap: 12 },
  bandRow: { gap: 6 },
  bandHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  bandTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bandDot: { width: 12, height: 12, borderRadius: 6 },
  bandName: { ...Typography.subheading },
  bandMeta: { ...Typography.body },
});
