import { LinearGradient } from 'expo-linear-gradient';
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
import { Hero3DScene } from '../components/common/Hero3DScene';
import { Avatar } from '../components/common/Avatar';
import { WalletPill } from '../components/common/WalletPill';
import { XpBar } from '../components/common/XpBar';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { IconButton } from '../components/common/IconButton';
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

/** Chunky extruded title: stacked darker copies give it real depth. */
function Title3D({ text }: { text: string }) {
  const depth = [7, 6, 5, 4, 3, 2, 1];
  return (
    <View>
      {depth.map((i) => (
        <Text
          key={i}
          style={[
            styles.brand,
            styles.brandLayer,
            { top: i, left: i * 0.5, color: i > 3 ? '#1E1470' : '#2E1F9A' },
          ]}
        >
          {text}
        </Text>
      ))}
      <Text style={[styles.brand, styles.brandTop]}>{text}</Text>
    </View>
  );
}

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
        <PressableScale
          onPress={() => router.push('/profile')}
          accessibilityRole="button"
          accessibilityLabel={`${t('profile')}: ${progress.playerName}`}
          style={[
            styles.profile,
            {
              backgroundColor: theme.surfaceStrong,
              borderColor: theme.border,
              shadowColor: theme.shadow,
            },
          ]}
        >
          <View>
            <Avatar name={progress.playerName} index={progress.avatar} size={42} />
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeText}>{progress.playerLevel}</Text>
            </View>
          </View>
          <View style={styles.profileText}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
              {progress.playerName}
            </Text>
            <XpBar xp={progress.xp} slim />
          </View>
        </PressableScale>
        <WalletPill coins={progress.coins} gems={progress.gems} />
        <PressableScale
          onPress={() => router.push('/settings')}
          accessibilityRole="button"
          accessibilityLabel={t('settings')}
          style={[
            styles.settingsBtn,
            {
              backgroundColor: theme.surfaceStrong,
              borderColor: theme.border,
              shadowColor: theme.shadow,
            },
          ]}
        >
          <Settings size={20} color={theme.text} />
        </PressableScale>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.slab}>
          <LinearGradient
            colors={['#6A4DFF', '#3E7BFA', '#36B8FF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.decoA} pointerEvents="none" />
            <View style={styles.decoB} pointerEvents="none" />
            <View style={styles.sheen} pointerEvents="none" />
            <View
              style={styles.brandRow}
              accessibilityRole="header"
              accessibilityLabel="Untangle 3D"
            >
              <Title3D text="UNTANGLE" />
              <View style={styles.brandBadge}>
                <Text style={styles.brandBadgeText}>3D</Text>
              </View>
            </View>
            <Hero3DScene height={96} />
            <View style={styles.progressRow}>
              <Text style={styles.heroSub}>
                {t('levelMode')} · {progress.completedLevels}/{TOTAL_LEVELS}
              </Text>
              <Text style={styles.heroSub}>{progress.stars}★</Text>
            </View>
            <ProgressBar
              progress={Math.max(0.05, progress.completion)}
              height={14}
              colors={['#FFE08F', '#FFB33D']}
            />
            <CustomButton
              label={`${t('play')}  ·  ${t('level')} ${progress.currentLevel}`}
              variant="success"
              size="lg"
              fullWidth
              icon={<Play size={24} color="#06281E" fill="#06281E" />}
              onPress={() => playLevel(progress.currentLevel)}
            />
          </LinearGradient>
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
          </View>
          <IconButton
            size={48}
            label={t('achievements')}
            icon={(c) => <Trophy size={22} color={c} />}
            onPress={() => router.push('/achievements')}
          />
        </GlassCard>

        <View style={styles.grid}>
          <PressableScale
            style={styles.tileWrap}
            onPress={() => router.push('/levels')}
            accessibilityRole="button"
            accessibilityLabel={t('levelMode')}
          >
            <LinearGradient
              colors={[Brand.primaryLight, Brand.primaryDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.tile}
            >
              <View style={styles.tileIcon}>
                <Layers size={26} color="#fff" />
              </View>
              <Text style={styles.tileTitle} numberOfLines={1}>
                {t('levelMode')}
              </Text>
              <Text style={styles.tileSub} numberOfLines={1}>
                {progress.completedLevels}/{TOTAL_LEVELS}
              </Text>
            </LinearGradient>
          </PressableScale>

          <PressableScale
            style={styles.tileWrap}
            onPress={() => router.push({ pathname: '/game/[mode]', params: { mode: 'endless' } })}
            accessibilityRole="button"
            accessibilityLabel={t('endlessMode')}
          >
            <LinearGradient
              colors={['#F59BC5', Brand.secondaryDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.tile}
            >
              <View style={styles.tileIcon}>
                <InfinityIcon size={26} color="#fff" />
              </View>
              <Text style={styles.tileTitle} numberOfLines={1}>
                {t('endlessMode')}
              </Text>
              <Text style={styles.tileSub} numberOfLines={1}>
                {t('highScore')}: {formatNumber(highScore)}
              </Text>
            </LinearGradient>
          </PressableScale>

          <PressableScale
            style={styles.tileWrap}
            onPress={() => router.push({ pathname: '/game/[mode]', params: { mode: 'daily' } })}
            accessibilityRole="button"
            accessibilityLabel={t('dailyChallenge')}
          >
            <LinearGradient
              colors={['#FFE08F', '#F2A93B']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.tile}
            >
              <View style={[styles.tileIcon, { backgroundColor: 'rgba(74,54,0,0.15)' }]}>
                {progress.dailyDone ? (
                  <Check size={26} color="#4A3600" strokeWidth={3} />
                ) : (
                  <Calendar size={26} color="#4A3600" />
                )}
              </View>
              {progress.dailyStreak > 0 ? (
                <View style={styles.streak}>
                  <Flame size={14} color={Brand.danger} />
                  <Text style={styles.streakText}>{progress.dailyStreak}</Text>
                </View>
              ) : null}
              <Text style={[styles.tileTitle, { color: '#4A3600' }]} numberOfLines={1}>
                {t('dailyChallenge')}
              </Text>
              <Text style={[styles.tileSub, { color: '#6B4C00' }]} numberOfLines={1}>
                {progress.dailyDone ? t('dailyDone') : t('dailyDesc')}
              </Text>
            </LinearGradient>
          </PressableScale>

          <PressableScale
            style={styles.tileWrap}
            onPress={() => router.push('/missions')}
            accessibilityRole="button"
            accessibilityLabel={t('missions')}
          >
            <LinearGradient
              colors={['#2CD3BF', '#1488B8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.tile}
            >
              <View style={styles.tileIcon}>
                <ListChecks size={26} color="#fff" />
              </View>
              {progress.claimableMissions > 0 ? (
                <View style={styles.claimBadge}>
                  <Text style={styles.claimBadgeText}>{progress.claimableMissions}</Text>
                </View>
              ) : null}
              <Text style={styles.tileTitle} numberOfLines={1}>
                {t('missions')}
              </Text>
              <Text style={styles.tileSub} numberOfLines={1}>
                {t('dailyMissions')}
              </Text>
            </LinearGradient>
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
    gap: 10,
    paddingVertical: 6,
    paddingHorizontal: 8,
    paddingRight: 14,
    borderRadius: 999,
    borderWidth: 1,
    flex: 1,
    minWidth: 0,
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  profileText: { flex: 1, gap: 4, minWidth: 0 },
  levelBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    backgroundColor: Brand.accent,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeText: { color: '#4A3600', fontFamily: Fonts.headingExtra, fontSize: 11 },
  wallet: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 10,
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  walletItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  walletText: { ...Typography.subheading, fontSize: 15 },
  walletDivider: { width: 1, height: 22, opacity: 0.7 },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  name: { ...Typography.subheading },
  meta: { ...Typography.caption },
  scroll: { paddingBottom: 24, gap: 14, paddingTop: 4 },
  slab: {
    backgroundColor: '#2B1E80',
    borderRadius: 30,
    paddingBottom: 8,
    shadowColor: '#2B1E80',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  hero: {
    borderRadius: 28,
    padding: 18,
    gap: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '38%',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  decoA: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255,255,255,0.10)',
    top: -70,
    right: -50,
  },
  decoB: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.07)',
    bottom: -50,
    left: -30,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 8 },
  brand: { ...Typography.display, fontSize: 40, letterSpacing: 1 },
  brandLayer: { position: 'absolute' },
  brandTop: {
    color: '#FFFFFF',
    textShadowColor: 'rgba(255,255,255,0.5)',
    textShadowOffset: { width: -1, height: -1 },
    textShadowRadius: 1,
  },
  brandBadge: {
    backgroundColor: Brand.secondary,
    paddingHorizontal: 12,
    paddingVertical: 2,
    borderRadius: 12,
    borderBottomWidth: 5,
    borderBottomColor: Brand.secondaryDark,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.55)',
    marginTop: 2,
    transform: [{ rotate: '-4deg' }],
  },
  brandBadgeText: { ...Typography.title, color: '#fff', letterSpacing: 3 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  heroSub: { ...Typography.caption, color: 'rgba(255,255,255,0.92)', fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tileWrap: { width: '48%', flexGrow: 1 },
  tile: {
    borderRadius: 24,
    padding: 14,
    gap: 4,
    minHeight: 132,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  tileIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  tileTitle: { ...Typography.heading, color: '#fff' },
  tileSub: { ...Typography.caption, color: 'rgba(255,255,255,0.9)' },
  claimBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    paddingHorizontal: 6,
    backgroundColor: Brand.secondary,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimBadgeText: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 14 },
  scoreCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  scoreText: { flex: 1, gap: 2 },
  scoreLabel: {
    ...Typography.caption,
    color: '#6B4C00',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  scoreValue: {
    ...Typography.display,
    fontSize: 32,
    color: '#4A3600',
    fontVariant: ['tabular-nums'],
  },
  scoreSub: { ...Typography.caption, color: '#6B4C00' },
  streak: {
    position: 'absolute',
    top: 12,
    right: 12,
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
