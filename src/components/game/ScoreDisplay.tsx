import { StyleSheet, Text, View } from 'react-native';
import { Typography } from '../../constants/typography';
import { useTheme } from '../../hooks/useGame';
import { formatNumber } from '../../utils/formatting';

interface Props {
  label: string;
  value: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

/** Labelled numeric stat used in the HUD (score, crossings...). */
export function ScoreDisplay({ label, value, color, align = 'center' }: Props) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.wrap,
        {
          alignItems: align === 'center' ? 'center' : align === 'left' ? 'flex-start' : 'flex-end',
        },
      ]}
    >
      <Text style={[styles.label, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[styles.value, { color: color ?? theme.text }]}>{formatNumber(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { minWidth: 70 },
  label: { ...Typography.caption, textTransform: 'uppercase', letterSpacing: 0.8 },
  value: { ...Typography.number, fontVariant: ['tabular-nums'] },
});
