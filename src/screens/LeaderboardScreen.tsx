import { Crown, Medal } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { GlassCard } from '../components/common/GlassCard';
import { StarRating } from '../components/common/StarRating';
import { AppHeader } from '../components/layout/AppHeader';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useProgressStore } from '../store/progressStore';
import { formatNumber, formatTime } from '../utils/formatting';

const MEDALS = [Brand.accentDark, '#A9B2C3', '#C98B5A'];

/** Local leaderboard: the player's best endless runs and best level results on this device. */
export default function LeaderboardScreen() {
  const t = useT();
  const theme = useTheme();
  const runs = useProgressStore((s) => s.endlessRuns);
  const completed = useProgressStore((s) => s.completed);
  const name = useProgressStore((s) => s.playerName);

  const topLevels = Object.entries(completed)
    .map(([level, r]) => ({ level: Number(level), ...r }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return (
    <Screen>
      <AppHeader title={t('leaderboard')} />
      <Text style={[styles.sub, { color: theme.textMuted }]}>{t('localBoard')}</Text>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.section, { color: theme.text }]}>{t('endlessMode')}</Text>
        {runs.length === 0 ? (
          <GlassCard>
            <Text style={[Typography.body, { color: theme.textMuted, textAlign: 'center' }]}>
              {t('noRuns')}
            </Text>
          </GlassCard>
        ) : (
          runs.map((r, i) => (
            <GlassCard key={`${r.date}-${i}-${r.score}`} style={styles.row} padding={14}>
              <View style={styles.rank}>
                {i < 3 ? (
                  <Medal size={26} color={MEDALS[i]} />
                ) : (
                  <Text style={[styles.rankText, { color: theme.textMuted }]}>{i + 1}</Text>
                )}
              </View>
              <View style={styles.body}>
                <Text style={[styles.name, { color: theme.text }]}>{name}</Text>
                <Text style={[styles.meta, { color: theme.textMuted }]}>
                  {t('round')} {r.round} · {t('streak')} {r.streak} · {r.date}
                </Text>
              </View>
              <Text style={[styles.score, { color: Brand.primary }]}>{formatNumber(r.score)}</Text>
            </GlassCard>
          ))
        )}

        {topLevels.length > 0 ? (
          <>
            <Text style={[styles.section, { color: theme.text, marginTop: 10 }]}>
              {t('levelMode')}
            </Text>
            {topLevels.map((r, i) => (
              <GlassCard key={r.level} style={styles.row} padding={14}>
                <View style={styles.rank}>
                  {i === 0 ? (
                    <Crown size={26} color={Brand.accentDark} />
                  ) : (
                    <Text style={[styles.rankText, { color: theme.textMuted }]}>{i + 1}</Text>
                  )}
                </View>
                <View style={styles.body}>
                  <Text style={[styles.name, { color: theme.text }]}>
                    {t('level')} {r.level}
                  </Text>
                  <Text style={[styles.meta, { color: theme.textMuted }]}>
                    {formatTime(r.timeSeconds)} · {r.moves} {t('moves')}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Text style={[styles.score, { color: Brand.primary }]}>
                    {formatNumber(r.score)}
                  </Text>
                  <StarRating stars={r.stars} size={12} />
                </View>
              </GlassCard>
            ))}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sub: { ...Typography.body, textAlign: 'center', marginBottom: 6 },
  scroll: { gap: 10, paddingBottom: 20 },
  section: { ...Typography.heading, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rank: { width: 34, alignItems: 'center' },
  rankText: { ...Typography.number },
  body: { flex: 1, gap: 2 },
  name: { ...Typography.subheading },
  meta: { ...Typography.caption, fontWeight: '500' },
  score: { ...Typography.number },
});
