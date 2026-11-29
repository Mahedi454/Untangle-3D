import { Check, Gem, Zap } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CoinBadge, CoinIcon, GemBadge } from '../components/common/CoinBadge';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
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

function MissionRow({ view, onClaim }: { view: MissionView; onClaim: (id: string) => void }) {
  const t = useT();
  const theme = useTheme();
  const { def, progress, complete, claimed } = view;
  return (
    <GlassCard style={styles.row} padding={14}>
      <View style={styles.rowTop}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
          {t(`mission_${def.id}` as TranslationKey)}
        </Text>
        {claimed ? (
          <View style={styles.doneTag}>
            <Check size={14} color={Brand.success} />
            <Text style={[styles.doneText, { color: Brand.success }]}>{t('claimed')}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.barRow}>
        <ProgressBar
          progress={progress / def.target}
          height={10}
          colors={complete ? Gradients.success : Gradients.progress}
          style={styles.bar}
        />
        <Text style={[styles.count, { color: theme.textMuted }]}>
          {progress}/{def.target}
        </Text>
      </View>

      <View style={styles.rewardRow}>
        <View style={styles.rewards}>
          {def.reward.coins > 0 ? (
            <View style={styles.reward}>
              <CoinIcon size={16} />
              <Text style={[styles.rewardText, { color: theme.text }]}>{def.reward.coins}</Text>
            </View>
          ) : null}
          {def.reward.xp > 0 ? (
            <View style={styles.reward}>
              <Zap size={16} color={Brand.blue} />
              <Text style={[styles.rewardText, { color: theme.text }]}>{def.reward.xp}</Text>
            </View>
          ) : null}
          {def.reward.gems > 0 ? (
            <View style={styles.reward}>
              <Gem size={16} color={Brand.cyan} />
              <Text style={[styles.rewardText, { color: theme.text }]}>{def.reward.gems}</Text>
            </View>
          ) : null}
        </View>
        {!claimed ? (
          <CustomButton
            label={t('claim')}
            size="sm"
            variant="success"
            disabled={!complete}
            onPress={() => onClaim(def.id)}
          />
        ) : null}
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
        <Text style={[styles.reset, { color: theme.textMuted }]}>
          {t('resetsIn')} {formatCountdown(ms)}
        </Text>
      </View>
      {views.map((v) => (
        <MissionRow key={v.def.id} view={v} onClaim={onClaim} />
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

  return (
    <Screen>
      <AppHeader
        title={t('missions')}
        right={
          <View style={styles.badges}>
            <CoinBadge amount={coins} compact />
            <GemBadge amount={gems} compact />
          </View>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Section period="daily" views={listMissions(missions, 'daily')} onClaim={onClaim} />
        <Section period="weekly" views={listMissions(missions, 'weekly')} onClaim={onClaim} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 20, paddingBottom: 20, paddingTop: 4 },
  badges: { gap: 4, alignItems: 'flex-end' },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sectionTitle: { ...Typography.heading },
  reset: { ...Typography.caption },
  row: { gap: 10 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { ...Typography.subheading, flex: 1 },
  doneTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  doneText: { ...Typography.caption },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { flex: 1 },
  count: { ...Typography.caption, minWidth: 44, textAlign: 'right' },
  rewardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rewards: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  rewardText: { ...Typography.subheading },
});
