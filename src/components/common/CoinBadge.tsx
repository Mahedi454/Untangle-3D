import { StyleSheet, Text, View } from 'react-native';
import { Brand } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { useTheme } from '../../hooks/useGame';
import { formatNumber } from '../../utils/formatting';

/** Golden coin glyph. */
export function CoinIcon({ size = 22 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: Brand.accent,
        borderWidth: size * 0.12,
        borderColor: Brand.accentDark,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.4,
          height: size * 0.4,
          borderRadius: size * 0.2,
          backgroundColor: 'rgba(255,255,255,0.55)',
        }}
      />
    </View>
  );
}

export function CoinBadge({ amount }: { amount: number }) {
  const theme = useTheme();
  return (
    <View
      style={[styles.pill, { backgroundColor: theme.surfaceStrong, borderColor: theme.border }]}
      accessibilityLabel={`${amount} coins`}
    >
      <CoinIcon />
      <Text style={[styles.text, { color: theme.text }]}>{formatNumber(amount)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  text: { ...Typography.subheading },
});
