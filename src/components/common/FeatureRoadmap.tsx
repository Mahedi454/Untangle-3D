import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { Lock } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { Brand, Gradients } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { useT, useTheme } from '../../hooks/useGame';
import { GlassCard } from './GlassCard';

interface Props {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Honest list of what this area will contain. Nothing here is interactive. */
  features: string[];
  /** Short label of the roadmap phase that delivers this area. */
  phase: string;
  requiresOnline?: boolean;
}

/**
 * Screen body for areas that are not built yet. It deliberately has no working-looking
 * controls: it tells the player what is planned and that it is not available.
 */
export function FeatureRoadmap({
  icon: Icon,
  title,
  description,
  features,
  phase,
  requiresOnline,
}: Props) {
  const theme = useTheme();
  const t = useT();
  return (
    <View style={styles.wrap}>
      <LinearGradient colors={[...Gradients.premium]} style={styles.hero}>
        <Icon size={54} color="#fff" />
      </LinearGradient>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.desc, { color: theme.textMuted }]}>{description}</Text>

      <View style={[styles.badge, { borderColor: Brand.accent }]}>
        <Lock size={14} color={Brand.accent} />
        <Text style={[styles.badgeText, { color: Brand.accent }]}>
          {t('notAvailable')} · {phase}
        </Text>
      </View>

      <GlassCard style={styles.list}>
        {features.map((f) => (
          <View key={f} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: Brand.cyan }]} />
            <Text style={[styles.feature, { color: theme.text }]}>{f}</Text>
          </View>
        ))}
        {requiresOnline ? (
          <Text style={[styles.online, { color: theme.textMuted }]}>{t('needsOnline')}</Text>
        ) : null}
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 12, paddingVertical: 8 },
  hero: {
    width: 120,
    height: 120,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  title: { ...Typography.title, textAlign: 'center' },
  desc: { ...Typography.body, textAlign: 'center', paddingHorizontal: 12 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeText: { ...Typography.caption },
  list: { alignSelf: 'stretch', gap: 10, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  feature: { ...Typography.body, flex: 1 },
  online: { ...Typography.caption, marginTop: 4 },
});
