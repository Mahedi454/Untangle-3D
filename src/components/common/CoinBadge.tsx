import { Gem } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { Brand } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { useTheme } from '../../hooks/useGame';
import { formatCompact, formatNumber } from '../../utils/formatting';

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

interface BadgeProps {
  amount: number;
  /** Smaller padding and abbreviated numbers (1.2k) for tight headers. */
  compact?: boolean;
}

export function CoinBadge({ amount, compact }: BadgeProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.pill,
        compact && styles.compact,
        { backgroundColor: theme.surfaceStrong, borderColor: theme.border },
      ]}
      accessibilityLabel={`${amount} coins`}
    >
      <CoinIcon size={compact ? 18 : 22} />
      <Text style={[styles.text, compact && styles.compactText, { color: theme.text }]}>
        {compact ? formatCompact(amount) : formatNumber(amount)}
      </Text>
    </View>
  );
}

/** Premium currency badge. */
export function GemBadge({ amount, compact }: BadgeProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.pill,
        compact && styles.compact,
        { backgroundColor: theme.surfaceStrong, borderColor: theme.border },
      ]}
      accessibilityLabel={`${amount} gems`}
    >
      <Gem size={compact ? 16 : 20} color={Brand.cyan} fill="rgba(69,230,210,0.25)" />
      <Text style={[styles.text, compact && styles.compactText, { color: theme.text }]}>
        {compact ? formatCompact(amount) : formatNumber(amount)}
      </Text>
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
  compact: { gap: 5, paddingVertical: 5, paddingHorizontal: 8 },
  text: { ...Typography.subheading },
  compactText: { fontSize: 14 },
});
