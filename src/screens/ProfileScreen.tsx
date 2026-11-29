import { useRouter } from 'expo-router';
import { BarChart3, ChevronRight, Settings, Trophy } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CoinBadge } from '../components/common/CoinBadge';
import { GlassCard } from '../components/common/GlassCard';
import { PressableScale } from '../components/common/PressableScale';
import { AppHeader } from '../components/layout/AppHeader';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import { Fonts, Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { useProgressStore } from '../store/progressStore';
import { formatNumber, formatPlaytime } from '../utils/formatting';

function Stat({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.stat}>
      <Text
        style={[styles.statValue, { color: theme.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: theme.textMuted }]}>{label}</Text>
    </View>
  );
}

function LinkRow({
  icon,
  label,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      pressedScale={0.98}
      style={[styles.link, { backgroundColor: theme.surfaceStrong, borderColor: theme.border }]}
    >
      {icon}
      <Text style={[styles.linkText, { color: theme.text }]}>{label}</Text>
      <ChevronRight size={20} color={theme.textMuted} />
    </PressableScale>
  );
}

/** Profile tab: real data from this device; hub for achievements, statistics and settings. */
export default function ProfileScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const progress = useGameProgress();
  const p = useProgressStore();

  return (
    <Screen>
      <AppHeader
        title={t('profile')}
        showBack={false}
        right={<CoinBadge amount={progress.coins} />}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.hero} padding={20}>
          <View style={[styles.avatar, { backgroundColor: Brand.primary }]}>
            <Text style={styles.avatarText}>{progress.playerName.slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
            {progress.playerName}
          </Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>
            {t('level')} {progress.currentLevel} · {formatNumber(progress.totalScore)} {t('score')}
          </Text>
        </GlassCard>

        <GlassCard style={styles.statsCard} padding={16}>
          <View style={styles.statRow}>
            <Stat label={t('puzzlesSolved')} value={formatNumber(p.totalPuzzlesSolved)} />
            <Stat label={t('totalStars')} value={`${progress.stars}`} />
          </View>
          <View style={styles.statRow}>
            <Stat label={t('highScore')} value={formatNumber(p.endless.highScore)} />
            <Stat label={t('playtime')} value={formatPlaytime(p.totalPlaytime)} />
          </View>
        </GlassCard>

        <LinkRow
          icon={<Trophy size={22} color={Brand.accent} />}
          label={t('achievements')}
          onPress={() => router.push('/achievements')}
        />
        <LinkRow
          icon={<BarChart3 size={22} color={Brand.blue} />}
          label={t('statistics')}
          onPress={() => router.push('/statistics')}
        />
        <LinkRow
          icon={<Settings size={22} color={Brand.primaryLight} />}
          label={t('settings')}
          onPress={() => router.push('/settings')}
        />
      </ScrollView>
      <BottomNavigation active="profile" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 12, paddingBottom: 16 },
  hero: { alignItems: 'center', gap: 6 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 38 },
  name: { ...Typography.title },
  sub: { ...Typography.body },
  statsCard: { gap: 14 },
  statRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { ...Typography.title },
  statLabel: { ...Typography.caption, textAlign: 'center' },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  linkText: { ...Typography.subheading, flex: 1 },
});
