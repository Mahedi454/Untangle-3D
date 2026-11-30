import { CalendarDays, Check, Gem, ListChecks, Sun, Zap } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CoinBadge, CoinIcon, GemBadge } from '../components/common/CoinBadge';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { PageBanner } from '../components/common/PageBanner';
import { ProgressBar } from '../components/common/ProgressBar';
import { AppHeader } from '../components/layout/AppHeader';
import { Screen } from '../components/layout/Screen';
import { Brand, Gradients } from '../constants/colors';
import type { TranslationKey } from '../constants/i18n';
import type { MissionPeriod } from '../constants/missions';
import { Typography } from '../constants/typography';
import { listMissions, msUntilReset, type MissionView } from '../engine/missionEngine';
import { useT, useTheme } from '../hooks/useGame';
import { useSound } from '../hooks/useSound';
import { useProgressStore } from '../store/progressStore';

function formatCountdown(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(totalMinutes / 1440);
  const h = Math.floor((totalMinutes % 1440) / 60);
  const m = totalMinutes % 60;
  if (d > 0) return `${d}d ${h}h`;
  return `${h}h ${m}m`;
}

function RewardPill({ icon, value }: { icon: React.ReactNode; value: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: theme.surface }]}>
      {icon}
      <Text style={[styles.pillText, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

function MissionRow({
  view,
  period,
  onClaim,
}: {
  view: MissionView;
  period: MissionPeriod;
  onClaim: (id: string) => void;
}) {
  const t = useT();
  const theme = useTheme();
  const { def, progress, complete, claimed } = view;
  const ready = complete && !claimed;
  const tint = period === 'daily' ? Brand.cyan : Brand.secondary;
  return (
    <GlassCard
      style={[
        styles.row,
        ready && { borderColor: Brand.accent, borderWidth: 2 },
        claimed && { opacity: 0.72 },
      ]}
      padding={14}
    >
      <View style={styles.rowTop}>
        <View style={[styles.badge, { backgroundColor: `${tint}2A` }]}>
          {claimed ? (
            <Check size={24} color={Brand.success} strokeWidth={3} />
          ) : period === 'daily' ? (
            <Sun size={24} color={tint} />
          ) : (
            <CalendarDays size={24} color={tint} />
          )}
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
            {t(`mission_${def.id}` as TranslationKey)}
          </Text>
          <View style={styles.barRow}>
            <ProgressBar
              progress={progress / def.target}
              height={10}
              colors={complete ? Gradients.success : Gradients.progress}
              style={styles.bar}
            />
            <Text style={[styles.count, { color: theme.textMuted }]}>
              {Math.min(progress, def.target)}/{def.target}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.rewardRow}>
        <View style={styles.rewards}>
          {def.reward.coins > 0 ? (
            <RewardPill icon={<CoinIcon size={16} />} value={def.reward.coins} />
          ) : null}
          {def.reward.xp > 0 ? (
            <RewardPill icon={<Zap size={16} color={Brand.blue} />} value={def.reward.xp} />
          ) : null}
          {def.reward.gems > 0 ? (
            <RewardPill icon={<Gem size={16} color={Brand.cyan} />} value={def.reward.gems} />
          ) : null}
        </View>
        {claimed ? (
          <Text style={[styles.doneText, { color: Brand.success }]}>{t('claimed')}</Text>
        ) : (
          <CustomButton
            label={t('claim')}
            size="sm"
            variant={ready ? 'accent' : 'success'}
            disabled={!complete}
            onPress={() => onClaim(def.id)}
          />
        )}
      </View>
    </GlassCard>
  );
}

function Section({
  period,
  views,
  onClaim,
}: {
  period: MissionPeriod;
  views: MissionView[];
  onClaim: (id: string) => void;
}) {
  const t = useT();
  const theme = useTheme();
  const [ms, setMs] = useState(() => msUntilReset(period));
  useEffect(() => {
    const id = setInterval(() => setMs(msUntilReset(period)), 30000);
    return () => clearInterval(id);
  }, [period]);
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {t(period === 'daily' ? 'dailyMissions' : 'weeklyMissions')}
        </Text>
        <View style={[styles.resetPill, { backgroundColor: theme.surface }]}>
          <Text style={[styles.reset, { color: theme.textMuted }]}>
            {t('resetsIn')} {formatCountdown(ms)}
          </Text>
        </View>
      </View>
      {views.map((v) => (
        <MissionRow key={v.def.id} view={v} period={period} onClaim={onClaim} />
      ))}
    </View>
  );
}

export default function MissionsScreen() {
  const t = useT();
  const { play } = useSound();
  const missions = useProgressStore((s) => s.missions);
  const coins = useProgressStore((s) => s.coins);
  const gems = useProgressStore((s) => s.gems);
  const syncMissions = useProgressStore((s) => s.syncMissions);
  const claimReward = useProgressStore((s) => s.claimMissionReward);

  useEffect(() => {
    syncMissions();
  }, [syncMissions]);

  const onClaim = (id: string) => {
    if (claimReward(id)) play('victory');
  };

  const daily = listMissions(missions, 'daily');
  const weekly = listMissions(missions, 'weekly');
  const all = [...daily, ...weekly];
  const doneCount = all.filter((v) => v.claimed).length;
  const readyCount = all.filter((v) => v.complete && !v.claimed).length;

  return (
    <Screen>
      <AppHeader title={t('missions')} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <PageBanner
          colors={['#12B5A6', '#3E7BFA']}
          icon={<ListChecks size={28} color="#fff" />}
          headline={`${doneCount}/${all.length}`}
          sub={readyCount > 0 ? `${readyCount} ${t('claim')}` : t('claimed')}
          progress={all.length ? doneCount / all.length : 0}
          right={
            <View style={styles.badges}>
              <CoinBadge amount={coins} compact />
              <GemBadge amount={gems} compact />
            </View>
          }
        />
        <Section period="daily" views={daily} onClaim={onClaim} />
        <Section period="weekly" views={weekly} onClaim={onClaim} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 16, paddingBottom: 20, paddingTop: 4 },
  badges: { gap: 4, alignItems: 'flex-end' },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { ...Typography.heading },
  resetPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  reset: { ...Typography.caption },
  row: { gap: 12 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...Typography.subheading },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { flex: 1 },
  count: { ...Typography.caption, minWidth: 40, textAlign: 'right' },
  rewardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rewards: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillText: { ...Typography.subheading, fontSize: 15 },
  doneText: { ...Typography.subheading },
});
