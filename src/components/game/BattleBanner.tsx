import { Swords, Trophy } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { Brand } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { useT } from '../../hooks/useGame';
import { useGameStore } from '../../store/gameStore';
import { formatTime } from '../../utils/formatting';

/** During a battle: who you race and the time to beat, turning red once you are behind. */
export function BattleBanner() {
  const t = useT();
  const battle = useGameStore((s) => s.battle);
  const elapsed = useGameStore((s) => Math.floor(s.elapsed));
  const status = useGameStore((s) => s.status);
  if (!battle || (status !== 'playing' && status !== 'paused')) return null;
  const behind = elapsed >= battle.rivalTime;
  return (
    <View style={[styles.banner, behind && styles.behind]} accessibilityRole="text">
      <Swords size={18} color="#fff" />
      <Text style={styles.text} numberOfLines={1}>
        {t('battleVs')} {battle.rivalName} · {t('beatTime')} {formatTime(battle.rivalTime)}
      </Text>
    </View>
  );
}

/** Result of the battle, shown inside the victory / defeat dialogs. */
export function BattleResultLine() {
  const t = useT();
  const battle = useGameStore((s) => s.battle);
  const result = battle?.result;
  if (!battle || !result) return null;
  return (
    <View style={[styles.result, { backgroundColor: result.won ? Brand.success : Brand.danger }]}>
      <Trophy size={18} color="#fff" />
      <Text style={styles.text}>
        {result.won ? t('battleWon') : t('battleLost')} · {result.delta > 0 ? '+' : ''}
        {result.delta} {t('trophies')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.primary,
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  behind: { backgroundColor: Brand.danger },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginVertical: 8,
  },
  text: { ...Typography.caption, color: '#fff' },
});
