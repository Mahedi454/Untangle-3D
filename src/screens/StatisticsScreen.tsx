import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { ProgressBar } from '../components/common/ProgressBar';
import { AppHeader } from '../components/layout/AppHeader';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { Screen } from '../components/layout/Screen';
import { DIFFICULTY_BANDS, TOTAL_LEVELS } from '../constants/levels';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { useProgressStore } from '../store/progressStore';
import { formatNumber, formatPlaytime } from '../utils/formatting';

function Stat({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <GlassCard style={styles.stat} padding={14}>
      <Text
        style={[styles.statValue, { color: theme.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: theme.textMuted }]}>{label}</Text>
    </GlassCard>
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
        <View style={styles.grid}>
          <Stat label={t('puzzlesSolved')} value={formatNumber(p.totalPuzzlesSolved)} />
          <Stat label={t('playtime')} value={formatPlaytime(p.totalPlaytime)} />
          <Stat label={t('totalStars')} value={`${progress.stars}/${progress.maxStars}`} />
          <Stat
            label={t('levelsCompleted')}
            value={`${progress.completedLevels}/${TOTAL_LEVELS}`}
          />
          <Stat label={t('totalMoves')} value={formatNumber(p.totalMoves)} />
          <Stat label={t('hintsUsed')} value={formatNumber(p.hintsUsed)} />
          <Stat label={t('highScore')} value={formatNumber(p.endless.highScore)} />
          <Stat label={t('bestRound')} value={String(p.endless.bestRound)} />
          <Stat label={t('longestStreak')} value={String(p.endless.longestStreak)} />
          <Stat label={t('dailyStreak')} value={String(p.dailyStreak)} />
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
                  <Text style={[styles.bandName, { color: theme.text }]}>{t(band.id)}</Text>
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
      <BottomNavigation active="statistics" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 14, paddingBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '48%', flexGrow: 1, alignItems: 'center', gap: 4 },
  statValue: { ...Typography.title },
  statLabel: { ...Typography.caption, textAlign: 'center' },
  bands: { gap: 12 },
  bandRow: { gap: 6 },
  bandHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  bandName: { ...Typography.subheading },
  bandMeta: { ...Typography.body },
});
