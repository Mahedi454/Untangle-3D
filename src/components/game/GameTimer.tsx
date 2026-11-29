import { Timer } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { Brand } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { useT, useTheme } from '../../hooks/useGame';
import { useClock } from '../../hooks/useTimer';
import { formatTime } from '../../utils/formatting';

/** Elapsed time (level/daily) or countdown (endless). */
export function GameTimer() {
  const theme = useTheme();
  const t = useT();
  const { elapsed, remaining } = useClock();
  const countdown = remaining !== null;
  const value = countdown ? remaining : elapsed;
  const urgent = countdown && remaining <= 10;
  const color = urgent ? Brand.danger : theme.text;
  return (
    <View style={styles.wrap} accessibilityLabel={`${t('time')} ${formatTime(value)}`}>
      <Timer size={16} color={urgent ? Brand.danger : theme.textMuted} />
      <Text style={[styles.value, { color }]}>{formatTime(Math.ceil(value))}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  value: { ...Typography.number, fontVariant: ['tabular-nums'] },
});
