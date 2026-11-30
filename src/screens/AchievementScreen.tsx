import {
  Calendar,
  Check,
  Clock,
  Crown,
  Flame,
  Infinity as InfinityIcon,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CoinIcon } from '../components/common/CoinBadge';
import { PageBanner } from '../components/common/PageBanner';
import { GlassCard } from '../components/common/GlassCard';
import { ProgressBar } from '../components/common/ProgressBar';
import { AppHeader } from '../components/layout/AppHeader';
import { Screen } from '../components/layout/Screen';
import { ACHIEVEMENTS, type AchievementDef } from '../constants/achievements';
import { Brand } from '../constants/colors';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useProgressStore } from '../store/progressStore';

const ICONS = {
  sparkles: Sparkles,
  star: Star,
  trophy: Trophy,
  flame: Flame,
  infinity: InfinityIcon,
  clock: Clock,
  calendar: Calendar,
  crown: Crown,
} as const;

function Row({
  def,
  progress,
  unlocked,
}: {
  def: AchievementDef;
  progress: number;
  unlocked: boolean;
}) {
  const theme = useTheme();
  const Icon = ICONS[def.icon];
  return (
    <GlassCard
      style={[styles.row, unlocked && { borderColor: Brand.accent, borderWidth: 2 }]}
      padding={14}
    >
      <View style={[styles.badge, { backgroundColor: unlocked ? Brand.accent : theme.boardGrid }]}>
        {unlocked ? <Icon size={26} color="#4A3600" /> : <Icon size={26} color={theme.textMuted} />}
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
            {def.title}
          </Text>
          {unlocked ? <Check size={18} color={Brand.success} /> : null}
        </View>
        <Text style={[styles.desc, { color: theme.textMuted }]}>{def.description}</Text>
        <View style={styles.progressRow}>
          <ProgressBar
            progress={progress / def.target}
            height={8}
            colors={
              unlocked ? [Brand.success, Brand.successDark] : [Brand.secondary, Brand.primary]
            }
            style={styles.bar}
          />
          <Text style={[styles.count, { color: theme.textMuted }]}>
            {Math.min(progress, def.target)}/{def.target}
          </Text>
        </View>
      </View>
      <View style={[styles.reward, { backgroundColor: theme.surface }]}>
        <CoinIcon size={16} />
        <Text style={[styles.rewardText, { color: theme.text }]}>{def.reward}</Text>
      </View>
    </GlassCard>
  );
}

export default function AchievementScreen() {
  const t = useT();
  const achievements = useProgressStore((s) => s.achievements);
  const unlockedCount = ACHIEVEMENTS.filter((a) => achievements[a.id]?.unlockedAt != null).length;

  return (
    <Screen>
      <AppHeader title={t('achievements')} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <PageBanner
          colors={['#F59E0B', '#EF6C3A']}
          icon={<Trophy size={28} color="#fff" fill="#FFF1C9" />}
          headline={`${unlockedCount}/${ACHIEVEMENTS.length}`}
          sub={t('unlocked')}
          progress={unlockedCount / ACHIEVEMENTS.length}
        />
        {ACHIEVEMENTS.map((def) => (
          <Row
            key={def.id}
            def={def}
            progress={achievements[def.id]?.progress ?? 0}
            unlocked={achievements[def.id]?.unlockedAt != null}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 10, paddingBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { ...Typography.subheading, flexShrink: 1 },
  desc: { ...Typography.caption },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  bar: { flex: 1 },
  count: { ...Typography.caption, minWidth: 44, textAlign: 'right' },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  rewardText: { ...Typography.subheading, fontSize: 14 },
});
