import { Crown, Flame, Infinity as InfinityIcon, Layers, Trophy } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { GlassCard } from '../components/common/GlassCard';
import { PageBanner } from '../components/common/PageBanner';
import { StarRating } from '../components/common/StarRating';
import { AppHeader } from '../components/layout/AppHeader';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useProgressStore } from '../store/progressStore';
import { formatNumber, formatTime } from '../utils/formatting';

const PODIUM = ['#FFC857', '#C4CCDD', '#D9955F'];

/** Rank medal: crown on gold for first place, coloured numbers for second and third. */
function RankBadge({ rank }: { rank: number }) {
  const theme = useTheme();
  const color = PODIUM[rank - 1];
  if (!color) {
    return (
      <View style={[styles.rank, { backgroundColor: theme.surface }]}>
        <Text style={[styles.rankText, { color: theme.textMuted }]}>{rank}</Text>
      </View>
    );
  }
  return (
    <View style={[styles.rank, { backgroundColor: color }]}>
      {rank === 1 ? (
        <Crown size={22} color="#4A3600" fill="#FFF1C9" />
      ) : (
        <Text style={[styles.rankText, { color: '#2B2A3A' }]}>{rank}</Text>
      )}
    </View>
  );
}

function SectionTitle({ icon, text }: { icon: React.ReactNode; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.sectionRow}>
      {icon}
      <Text style={[styles.section, { color: theme.text }]}>{text}</Text>
    </View>
  );
}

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

  const bestScore = Math.max(runs[0]?.score ?? 0, topLevels[0]?.score ?? 0);

  return (
    <Screen>
      <AppHeader title={t('leaderboard')} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <PageBanner
          colors={['#7C4DFF', '#EE72AD']}
          icon={<Trophy size={28} color="#fff" fill="#FFF1C9" />}
          headline={formatNumber(bestScore)}
          sub={`${name} · ${t('localBoard')}`}
        />

        <SectionTitle
          icon={<InfinityIcon size={22} color={Brand.cyan} />}
          text={t('endlessMode')}
        />
        {runs.length === 0 ? (
          <GlassCard>
            <Text style={[Typography.body, { color: theme.textMuted, textAlign: 'center' }]}>
              {t('noRuns')}
            </Text>
          </GlassCard>
        ) : (
          runs.map((r, i) => (
            <GlassCard
              key={`${r.date}-${i}-${r.score}`}
              style={[styles.row, i < 3 && { borderColor: PODIUM[i], borderWidth: 2 }]}
              padding={14}
            >
              <RankBadge rank={i + 1} />
              <View style={styles.body}>
                <Text style={[styles.name, { color: theme.text }]}>{name}</Text>
                <View style={styles.metaRow}>
                  <Layers size={13} color={theme.textMuted} />
                  <Text style={[styles.meta, { color: theme.textMuted }]}>
                    {t('round')} {r.round}
                  </Text>
                  <Flame size={13} color="#FF8A4C" />
                  <Text style={[styles.meta, { color: theme.textMuted }]}>{r.streak}</Text>
                  <Text style={[styles.meta, { color: theme.textMuted }]}>· {r.date}</Text>
                </View>
              </View>
              <Text style={[styles.score, { color: Brand.primary }]}>{formatNumber(r.score)}</Text>
            </GlassCard>
          ))
        )}

        {topLevels.length > 0 ? (
          <>
            <SectionTitle icon={<Trophy size={22} color={Brand.accent} />} text={t('levelMode')} />
            {topLevels.map((r, i) => (
              <GlassCard
                key={r.level}
                style={[styles.row, i < 3 && { borderColor: PODIUM[i], borderWidth: 2 }]}
                padding={14}
              >
                <RankBadge rank={i + 1} />
                <View style={styles.body}>
                  <Text style={[styles.name, { color: theme.text }]}>
                    {t('level')} {r.level}
                  </Text>
                  <Text style={[styles.meta, { color: theme.textMuted }]}>
                    {formatTime(r.timeSeconds)} · {r.moves} {t('moves')}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[styles.score, { color: Brand.primary }]}>
                    {formatNumber(r.score)}
                  </Text>
                  <StarRating stars={r.stars} size={14} />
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
  scroll: { gap: 10, paddingBottom: 20, paddingTop: 4 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  section: { ...Typography.heading },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rank: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: { ...Typography.number },
  body: { flex: 1, gap: 3 },
  name: { ...Typography.subheading },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  meta: { ...Typography.caption },
  score: { ...Typography.number, fontSize: 24 },
});
