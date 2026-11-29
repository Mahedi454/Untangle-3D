import { useRouter } from 'expo-router';
import { Fonts } from '../constants/typography';
import {
  Calendar,
  Check,
  Flame,
  Infinity as InfinityIcon,
  Layers,
  ListChecks,
  Play,
  Settings,
  Trophy,
} from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../components/common/Avatar';
import { CoinBadge, GemBadge } from '../components/common/CoinBadge';
import { XpBar } from '../components/common/XpBar';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { IconButton } from '../components/common/IconButton';
import { Logo } from '../components/common/Logo';
import { PressableScale } from '../components/common/PressableScale';
import { ProgressBar } from '../components/common/ProgressBar';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import { TOTAL_LEVELS } from '../constants/levels';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { useProgressStore } from '../store/progressStore';
import { formatNumber } from '../utils/formatting';

export default function HomeScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const progress = useGameProgress();
  const highScore = useProgressStore((s) => s.endless.highScore);

  const playLevel = (level: number) =>
    router.push({ pathname: '/game/[mode]', params: { mode: 'level', level: String(level) } });

  return (
    <Screen>
      <View style={styles.topRow}>
        <View
          style={[
            styles.profile,
            { backgroundColor: theme.surfaceStrong, borderColor: theme.border },
          ]}
          accessibilityLabel={`${t('playerName')}: ${progress.playerName}`}
        >
          <Avatar name={progress.playerName} index={progress.avatar} size={38} />
          <View style={styles.profileText}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
              {progress.playerName}
            </Text>
            <Text style={[styles.meta, { color: theme.textMuted }]}>
              {t('playerLevel')} {progress.playerLevel}
            </Text>
            <XpBar xp={progress.xp} slim />
          </View>
        </View>
        <View style={styles.spacer} />
        <CoinBadge amount={progress.coins} compact />
        <GemBadge amount={progress.gems} compact />
        <IconButton
          size={44}
          label={t('settings')}
          icon={(c) => <Settings size={20} color={c} />}
          onPress={() => router.push('/settings')}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.logo}>
          <Logo />
        </View>

        <GlassCard gradient={[Brand.accent, Brand.accentDark]} style={styles.scoreCard}>
          <View
            style={styles.scoreText}
            accessible
            accessibilityLabel={`${t('totalScore')}: ${formatNumber(progress.totalScore)}`}
          >
            <Text style={styles.scoreLabel}>{t('totalScore')}</Text>
            <Text style={styles.scoreValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatNumber(progress.totalScore)}
            </Text>
            <Text style={styles.scoreSub}>{t('totalScoreDesc')}</Text>
          </View>
          <IconButton
            size={48}
            label={t('achievements')}
            icon={(c) => <Trophy size={22} color={c} />}
            onPress={() => router.push('/achievements')}
          />
        </GlassCard>

        <PressableScale
          onPress={() => router.push('/missions')}
          accessibilityRole="button"
          accessibilityLabel={t('missions')}
        >
          <GlassCard style={styles.missionCard} padding={14}>
            <ListChecks size={26} color={Brand.cyan} />
            <View style={styles.cardBody}>
              <Text style={[styles.missionTitle, { color: theme.text }]}>{t('missions')}</Text>
              <Text style={[styles.missionSub, { color: theme.textMuted }]}>
                {t('dailyMissions')} · {t('weeklyMissions')}
              </Text>
            </View>
            {progress.claimableMissions > 0 ? (
              <View style={styles.claimBadge}>
                <Text style={styles.claimBadgeText}>{progress.claimableMissions}</Text>
              </View>
            ) : null}
          </GlassCard>
        </PressableScale>

        <CustomButton
          label={`${t('play')}  ·  ${t('level')} ${progress.currentLevel}`}
          variant="success"
          size="lg"
          fullWidth
          icon={<Play size={24} color="#fff" fill="#fff" />}
          onPress={() => playLevel(progress.currentLevel)}
        />

        <View style={styles.cards}>
          <PressableScale
            onPress={() => router.push('/levels')}
            accessibilityRole="button"
            accessibilityLabel={t('levelMode')}
          >
            <GlassCard gradient={[Brand.primaryLight, Brand.primaryDark]} style={styles.modeCard}>
              <Layers size={30} color="#fff" />
              <View style={styles.cardBody}>
                <Text style={styles.cardTitle}>{t('levelMode')}</Text>
                <Text style={styles.cardSub}>
                  {progress.completedLevels}/{TOTAL_LEVELS} · {progress.stars}★
                </Text>
                <ProgressBar
                  progress={progress.completion}
                  height={8}
                  colors={[Brand.accent, '#fff']}
                />
              </View>
            </GlassCard>
          </PressableScale>

          <PressableScale
            onPress={() => router.push({ pathname: '/game/[mode]', params: { mode: 'endless' } })}
            accessibilityRole="button"
            accessibilityLabel={t('endlessMode')}
          >
            <GlassCard gradient={['#F59BC5', Brand.secondaryDark]} style={styles.modeCard}>
              <InfinityIcon size={30} color="#fff" />
              <View style={styles.cardBody}>
                <Text style={styles.cardTitle}>{t('endlessMode')}</Text>
                <Text style={styles.cardSub}>
                  {t('highScore')}: {formatNumber(highScore)}
                </Text>
              </View>
            </GlassCard>
          </PressableScale>

          <PressableScale
            onPress={() => router.push({ pathname: '/game/[mode]', params: { mode: 'daily' } })}
            accessibilityRole="button"
            accessibilityLabel={t('dailyChallenge')}
          >
            <GlassCard gradient={['#FFE08F', Brand.accentDark]} style={styles.modeCard}>
              {progress.dailyDone ? (
                <Check size={30} color="#4A3600" />
              ) : (
                <Calendar size={30} color="#4A3600" />
              )}
              <View style={styles.cardBody}>
                <Text style={[styles.cardTitle, { color: '#4A3600' }]}>{t('dailyChallenge')}</Text>
                <View style={styles.dailyRow}>
                  <Text style={[styles.cardSub, { color: '#6B4C00' }]}>
                    {progress.dailyDone ? t('dailyDone') : t('dailyDesc')}
                  </Text>
                  {progress.dailyStreak > 0 ? (
                    <View style={styles.streak}>
                      <Flame size={14} color={Brand.danger} />
                      <Text style={styles.streakText}>{progress.dailyStreak}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </GlassCard>
          </PressableScale>
        </View>
      </ScrollView>

      <BottomNavigation active="home" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 6 },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 1,
    minWidth: 0,
    paddingRight: 16,
  },
  profileText: { flexShrink: 1 },
  spacer: { flex: 1 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Brand.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 17 },
  name: { ...Typography.subheading },
  meta: { ...Typography.caption },
  scroll: { paddingBottom: 24, gap: 18 },
  logo: { alignItems: 'center', paddingTop: 20, paddingBottom: 8 },
  missionCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  missionTitle: { ...Typography.heading },
  missionSub: { ...Typography.caption },
  claimBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    paddingHorizontal: 6,
    backgroundColor: Brand.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimBadgeText: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 14 },
  scoreCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  scoreText: { flex: 1, gap: 2 },
  scoreLabel: {
    ...Typography.caption,
    color: '#6B4C00',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  scoreValue: {
    ...Typography.display,
    fontSize: 36,
    color: '#4A3600',
    fontVariant: ['tabular-nums'],
  },
  scoreSub: { ...Typography.caption, color: '#6B4C00' },
  cards: { gap: 14, marginTop: 6 },
  modeCard: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18 },
  cardBody: { flex: 1, gap: 6 },
  cardTitle: { ...Typography.heading, color: '#fff' },
  cardSub: { ...Typography.body, color: 'rgba(255,255,255,0.9)' },
  dailyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  streakText: { fontFamily: Fonts.headingExtra, color: Brand.danger },
});
