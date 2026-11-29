import { useRouter } from 'expo-router';
import {
  Calendar,
  Check,
  Flame,
  Infinity as InfinityIcon,
  Layers,
  Pencil,
  Play,
  Settings,
  Trophy,
} from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CoinBadge } from '../components/common/CoinBadge';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { IconButton } from '../components/common/IconButton';
import { Logo } from '../components/common/Logo';
import { Modal } from '../components/common/Modal';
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
  const setPlayerName = useProgressStore((s) => s.setPlayerName);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const playLevel = (level: number) =>
    router.push({ pathname: '/game/[mode]', params: { mode: 'level', level: String(level) } });

  return (
    <Screen>
      <View style={styles.topRow}>
        <PressableScale
          style={[
            styles.profile,
            { backgroundColor: theme.surfaceStrong, borderColor: theme.border },
          ]}
          accessibilityRole="button"
          accessibilityLabel={`${t('playerName')}: ${progress.playerName}`}
          onPress={() => {
            setDraft(progress.playerName);
            setEditing(true);
          }}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{progress.playerName.slice(0, 1).toUpperCase()}</Text>
          </View>
          <View>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
              {progress.playerName}
            </Text>
            <Text style={[styles.meta, { color: theme.textMuted }]}>
              {t('level')} {progress.currentLevel}
            </Text>
          </View>
          <Pencil size={14} color={theme.textMuted} />
        </PressableScale>
        <View style={styles.topRight}>
          <CoinBadge amount={progress.coins} />
          <IconButton
            size={44}
            label={t('achievements')}
            icon={(c) => <Trophy size={20} color={c} />}
            onPress={() => router.push('/achievements')}
          />
          <IconButton
            size={44}
            label={t('settings')}
            icon={(c) => <Settings size={20} color={c} />}
            onPress={() => router.push('/settings')}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.logo}>
          <Logo />
        </View>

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

      <Modal visible={editing} onRequestClose={() => setEditing(false)}>
        <Text style={[Typography.heading, { color: theme.text, marginBottom: 12 }]}>
          {t('playerName')}
        </Text>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          maxLength={16}
          autoFocus
          style={[
            styles.input,
            { color: theme.text, borderColor: theme.border, backgroundColor: theme.surface },
          ]}
          placeholderTextColor={theme.textMuted}
          accessibilityLabel={t('playerName')}
        />
        <View style={styles.modalRow}>
          <CustomButton
            label={t('cancel')}
            variant="ghost"
            ghostColor={theme.textMuted}
            onPress={() => setEditing(false)}
          />
          <CustomButton
            label={t('continue')}
            variant="primary"
            onPress={() => {
              setPlayerName(draft);
              setEditing(false);
            }}
          />
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: 170,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Brand.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '900', fontSize: 17 },
  name: { ...Typography.subheading, maxWidth: 80 },
  meta: { ...Typography.caption },
  scroll: { paddingBottom: 16, gap: 18 },
  logo: { alignItems: 'center', paddingTop: 18, paddingBottom: 6 },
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
  streakText: { fontWeight: '900', color: Brand.danger },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...Typography.subheading,
  },
  modalRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
});
