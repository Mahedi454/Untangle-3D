import { useRouter } from 'expo-router';
import { Calendar, Infinity as InfinityIcon, Layers } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CoinBadge } from '../components/common/CoinBadge';
import { CustomButton, type ButtonVariant } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { AppHeader } from '../components/layout/AppHeader';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import { TOTAL_LEVELS } from '../constants/levels';
import { Typography } from '../constants/typography';
import { useT } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { useProgressStore } from '../store/progressStore';
import { formatNumber } from '../utils/formatting';

interface ModeCardProps {
  title: string;
  description: string;
  detail: string;
  icon: ReactNode;
  gradient: readonly [string, string];
  variant: ButtonVariant;
  onPlay: () => void;
  playLabel: string;
  dark?: boolean;
}

function ModeCard({
  title,
  description,
  detail,
  icon,
  gradient,
  variant,
  onPlay,
  playLabel,
  dark,
}: ModeCardProps) {
  const color = dark ? '#4A3600' : '#fff';
  return (
    <GlassCard gradient={gradient} style={styles.card} padding={20}>
      <View style={styles.iconBubble}>{icon}</View>
      <Text style={[styles.title, { color }]}>{title}</Text>
      <Text style={[styles.desc, { color: dark ? '#6B4C00' : 'rgba(255,255,255,0.92)' }]}>
        {description}
      </Text>
      <Text style={[styles.detail, { color }]}>{detail}</Text>
      <CustomButton label={playLabel} variant={variant} fullWidth onPress={onPlay} />
    </GlassCard>
  );
}

export default function ModeScreen() {
  const t = useT();
  const router = useRouter();
  const progress = useGameProgress();
  const highScore = useProgressStore((s) => s.endless.highScore);

  return (
    <Screen>
      <AppHeader
        title={t('chooseMode')}
        showBack={false}
        right={<CoinBadge amount={progress.coins} />}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ModeCard
          title={t('levelMode')}
          description={t('levelModeDesc')}
          detail={`${progress.completedLevels}/${TOTAL_LEVELS} · ${progress.stars}★`}
          icon={<Layers size={30} color="#fff" />}
          gradient={[Brand.primaryLight, Brand.primaryDark]}
          variant="accent"
          playLabel={t('play')}
          onPlay={() => router.push('/levels')}
        />
        <ModeCard
          title={t('endlessMode')}
          description={t('endlessModeDesc')}
          detail={`${t('highScore')}: ${formatNumber(highScore)}`}
          icon={<InfinityIcon size={30} color="#fff" />}
          gradient={['#F59BC5', Brand.secondaryDark]}
          variant="primary"
          playLabel={t('play')}
          onPlay={() => router.push({ pathname: '/game/[mode]', params: { mode: 'endless' } })}
        />
        <ModeCard
          title={t('dailyChallenge')}
          description={t('dailyDesc')}
          detail={progress.dailyDone ? `✓ ${t('dailyDone')}` : `+${50} ${t('dailyBonus')}`}
          icon={<Calendar size={30} color="#fff" />}
          gradient={['#FFE08F', Brand.accentDark]}
          variant="success"
          dark
          playLabel={t('play')}
          onPlay={() => router.push({ pathname: '/game/[mode]', params: { mode: 'daily' } })}
        />
      </ScrollView>
      <BottomNavigation active="modes" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 16, paddingBottom: 16, paddingTop: 4 },
  card: { gap: 8 },
  iconBubble: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { ...Typography.title },
  desc: { ...Typography.body },
  detail: { ...Typography.subheading, marginBottom: 8 },
});
