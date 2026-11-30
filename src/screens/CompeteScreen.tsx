import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Check, Crown, Medal, RefreshCw, Swords, Trophy, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CoinBadge } from '../components/common/CoinBadge';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { PressableScale } from '../components/common/PressableScale';
import { ProgressBar } from '../components/common/ProgressBar';
import { AppHeader } from '../components/layout/AppHeader';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import type { TranslationKey } from '../constants/i18n';
import { Typography } from '../constants/typography';
import { LEAGUES, leagueFor } from '../engine/battleEngine';
import { useT, useTheme } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { fetchArenaBoard, type ArenaBoard } from '../services/arenaService';
import { useProgressStore } from '../store/progressStore';
import { formatTime } from '../utils/formatting';

const PODIUM = ['#FFC857', '#C4CCDD', '#D9955F'];

function RankBadge({ rank }: { rank: number }) {
  const theme = useTheme();
  const color = PODIUM[rank - 1];
  return (
    <View style={[styles.rank, { backgroundColor: color ?? theme.surface }]}>
      {rank === 1 ? (
        <Crown size={18} color="#4A3600" fill="#FFF1C9" />
      ) : (
        <Text style={[styles.rankText, { color: color ? '#2B2A3A' : theme.textMuted }]}>
          {rank}
        </Text>
      )}
    </View>
  );
}

/** Compete tab: the Arena. Race simulated rivals for trophies and climb the leagues. */
export default function CompeteScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const progress = useGameProgress();
  const trophies = useProgressStore((s) => s.trophies);
  const battles = useProgressStore((s) => s.battles);
  const myName = useProgressStore((s) => s.playerName);
  const league = leagueFor(trophies);
  const nextLeague = LEAGUES[league.index + 1];
  const [board, setBoard] = useState<ArenaBoard | null>(null);
  const loadBoard = useCallback(() => {
    void fetchArenaBoard(20).then(setBoard);
  }, []);
  useEffect(loadBoard, [loadBoard, trophies]);

  return (
    <Screen>
      <AppHeader
        title={t('arena')}
        showBack={false}
        right={<CoinBadge amount={progress.coins} compact />}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={['#241B5C', '#3A2A8C', league.color]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1.2, y: 1.4 }}
          style={styles.hero}
        >
          <View style={styles.decoA} pointerEvents="none" />
          <View style={styles.decoB} pointerEvents="none" />
          <View style={[styles.trophyWrap, { shadowColor: league.color }]}>
            <Trophy size={52} color={league.color} fill={league.color} />
          </View>
          <Text style={styles.leagueName}>{t(`league_${league.id}` as TranslationKey)}</Text>
          <Text style={styles.trophyCount}>
            {trophies} {t('trophies')}
          </Text>
          <View style={styles.barWrap}>
            <ProgressBar progress={league.progress} height={12} colors={['#FFE08F', '#FFC857']} />
            <View style={styles.barLabels}>
              <Text style={styles.barText}>{t(`league_${league.id}` as TranslationKey)}</Text>
              {nextLeague ? (
                <Text style={styles.barText}>
                  {t(`league_${nextLeague.id}` as TranslationKey)} · {nextLeague.min}
                </Text>
              ) : null}
            </View>
          </View>
          {league.nextAt !== null ? (
            <Text style={styles.toNext}>
              {league.nextAt - trophies} {t('toNextLeague')}
            </Text>
          ) : null}
        </LinearGradient>

        <CustomButton
          label={`${t('battle')} · ${t('level')} ${progress.currentLevel}`}
          variant="success"
          size="lg"
          fullWidth
          icon={<Swords size={24} color="#06281E" />}
          onPress={() =>
            router.push({
              pathname: '/game/[mode]',
              params: { mode: 'level', level: String(progress.currentLevel), battle: '1' },
            })
          }
        />

        <GlassCard style={styles.card} padding={14}>
          <View style={styles.cardHead}>
            <Swords size={20} color={Brand.secondary} />
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('battleHistory')}</Text>
          </View>
          {battles.length === 0 ? (
            <Text style={[styles.muted, { color: theme.textMuted }]}>{t('noBattles')}</Text>
          ) : (
            battles.slice(0, 8).map((b) => (
              <View key={b.id} style={styles.row}>
                <View
                  style={[
                    styles.resultBadge,
                    { backgroundColor: b.won ? `${Brand.success}33` : `${Brand.danger}33` },
                  ]}
                >
                  {b.won ? (
                    <Check size={20} color={Brand.success} strokeWidth={3} />
                  ) : (
                    <X size={20} color={Brand.danger} strokeWidth={3} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
                    {t('battleVs')} {b.rival} · {t('level')} {b.level}
                  </Text>
                  <Text style={[styles.muted, { color: theme.textMuted }]}>
                    {b.yourTime === null ? '—' : formatTime(b.yourTime)} / {formatTime(b.rivalTime)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.deltaPill,
                    { backgroundColor: b.won ? `${Brand.success}26` : `${Brand.danger}26` },
                  ]}
                >
                  <Text style={[styles.delta, { color: b.won ? Brand.success : Brand.danger }]}>
                    {b.delta > 0 ? '+' : ''}
                    {b.delta}
                  </Text>
                </View>
              </View>
            ))
          )}
        </GlassCard>

        <GlassCard style={styles.card} padding={14}>
          <View style={styles.cardHead}>
            <Medal size={20} color={Brand.accent} />
            <Text style={[styles.sectionTitle, { color: theme.text, flex: 1 }]}>
              {t('globalRanking')}
            </Text>
            {board ? (
              <PressableScale
                onPress={loadBoard}
                accessibilityRole="button"
                accessibilityLabel={t('refresh')}
                style={[styles.refresh, { backgroundColor: theme.surface }]}
              >
                <RefreshCw size={16} color={theme.textMuted} />
              </PressableScale>
            ) : null}
          </View>
          {board === null ? (
            <Text style={[styles.muted, { color: theme.textMuted }]}>{t('rankingOffline')}</Text>
          ) : (
            <>
              {board.me ? (
                <View style={styles.meBanner}>
                  <Text style={styles.meText}>
                    {t('yourRank')}: #{board.me.rank} · {board.me.trophies} {t('trophies')}
                  </Text>
                </View>
              ) : null}
              {board.top.map((e) => {
                const mine = e.username === myName;
                return (
                  <View
                    key={`${e.rank}-${e.username}`}
                    style={[
                      styles.row,
                      mine && { backgroundColor: `${Brand.primary}1F`, borderRadius: 16 },
                    ]}
                  >
                    <RankBadge rank={e.rank} />
                    <Text
                      style={[styles.rowTitle, { color: theme.text, flex: 1 }]}
                      numberOfLines={1}
                    >
                      {e.username}
                    </Text>
                    <Trophy size={14} color={Brand.accent} fill={Brand.accent} />
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{e.trophies}</Text>
                  </View>
                );
              })}
            </>
          )}
        </GlassCard>

        <CustomButton
          label={t('leaderboard')}
          variant="primary"
          fullWidth
          onPress={() => router.push('/leaderboard')}
        />
        <Text style={[styles.note, { color: theme.textMuted }]}>{t('arenaNote')}</Text>
      </ScrollView>
      <BottomNavigation active="compete" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 16, gap: 12 },
  hero: {
    alignItems: 'center',
    gap: 6,
    borderRadius: 28,
    padding: 20,
    overflow: 'hidden',
    shadowColor: '#241B5C',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  decoA: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -80,
    right: -50,
  },
  decoB: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -40,
    left: -30,
  },
  trophyWrap: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    shadowOpacity: 0.7,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  leagueName: { ...Typography.title, color: '#fff', fontSize: 30, marginTop: 4 },
  trophyCount: { ...Typography.heading, color: 'rgba(255,255,255,0.92)' },
  barWrap: { alignSelf: 'stretch', gap: 6, marginTop: 8 },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  barText: { ...Typography.caption, color: 'rgba(255,255,255,0.85)' },
  toNext: { ...Typography.caption, color: 'rgba(255,255,255,0.92)' },
  card: { gap: 10 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { ...Typography.heading },
  muted: { ...Typography.caption },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  rowTitle: { ...Typography.subheading, fontSize: 15 },
  resultBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deltaPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  delta: { ...Typography.subheading },
  rank: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: { ...Typography.subheading, fontSize: 15 },
  refresh: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meBanner: {
    alignSelf: 'flex-start',
    backgroundColor: Brand.primary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  meText: { ...Typography.caption, color: '#fff', fontSize: 13 },
  note: { ...Typography.caption, textAlign: 'center' },
});
