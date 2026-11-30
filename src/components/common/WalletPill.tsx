import { Gem } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { Brand } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { useT, useTheme } from '../../hooks/useGame';
import { formatCompact } from '../../utils/formatting';
import { CoinIcon } from './CoinBadge';

/** One capsule with the coin and gem counts side by side (replaces two stacked badges). */
export function WalletPill({ coins, gems }: { coins: number; gems: number }) {
  const theme = useTheme();
  const t = useT();
  return (
    <View
      style={[
        styles.wallet,
        {
          backgroundColor: theme.surfaceStrong,
          borderColor: theme.border,
          shadowColor: theme.shadow,
        },
      ]}
    >
      <View style={styles.item} accessibilityLabel={`${t('coinsEarned')} ${coins}`}>
        <CoinIcon size={20} />
        <Text style={[styles.text, { color: theme.text }]}>{formatCompact(coins)}</Text>
      </View>
      <View style={[styles.divider, { backgroundColor: theme.border }]} />
      <View style={styles.item} accessibilityLabel={`${t('gems')} ${gems}`}>
        <Gem size={19} color={Brand.cyan} fill="rgba(69,230,210,0.3)" />
        <Text style={[styles.text, { color: theme.text }]}>{formatCompact(gems)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wallet: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 10,
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  text: { ...Typography.subheading, fontSize: 15 },
  divider: { width: 1, height: 22, opacity: 0.7 },
});
