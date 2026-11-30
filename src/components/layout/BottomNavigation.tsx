import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { Castle, Gamepad2, Home, Swords, User } from 'lucide-react-native';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand, Gradients } from '../../constants/colors';
import type { TranslationKey } from '../../constants/i18n';
import { Typography } from '../../constants/typography';
import { useT, useTheme } from '../../hooks/useGame';
import { useSound } from '../../hooks/useSound';
import { PressableScale } from '../common/PressableScale';

export type NavTab = 'home' | 'modes' | 'kingdom' | 'compete' | 'profile';

const TABS: { id: NavTab; label: TranslationKey; icon: typeof Home; href: Href }[] = [
  { id: 'home', label: 'home', icon: Home, href: '/home' },
  { id: 'modes', label: 'play', icon: Gamepad2, href: '/modes' },
  { id: 'kingdom', label: 'kingdom', icon: Castle, href: '/kingdom' },
  { id: 'compete', label: 'compete', icon: Swords, href: '/compete' },
  { id: 'profile', label: 'profile', icon: User, href: '/profile' },
];

/**
 * Bottom tab bar: a flat, full-width bar fixed to the bottom edge. The active tab gets a soft pill
 * behind its icon plus a coloured icon and label; everything else is muted.
 */
export function BottomNavigation({ active }: { active: NavTab }) {
  const theme = useTheme();
  const t = useT();
  const router = useRouter();
  const { click } = useSound();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  // Screen adds side padding and bottom inset; cancel them so the bar spans edge to edge.
  const side = Math.max(16, insets.left);
  const sideRight = Math.max(16, insets.right);
  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.surfaceStrong,
          borderColor: theme.border,
          shadowColor: theme.shadow,
          marginLeft: -side,
          marginRight: -sideRight,
          marginBottom: -(insets.bottom + 8),
          paddingBottom: insets.bottom + 10,
          paddingLeft: Math.max(insets.left, 8),
          paddingRight: Math.max(insets.right, 8),
        },
        landscape && styles.barLand,
      ]}
    >
      {TABS.map((tab) => {
        const selected = tab.id === active;
        const Icon = tab.icon;
        const color = selected ? Brand.primary : theme.textMuted;
        return (
          <PressableScale
            key={tab.id}
            style={[styles.tab, landscape && styles.tabLand]}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={t(tab.label)}
            pressedScale={0.94}
            onPress={() => {
              if (selected) return;
              click();
              router.replace(tab.href);
            }}
          >
            {selected ? (
              <View style={[styles.key, styles.keyActive]}>
                <LinearGradient
                  colors={[...Gradients.primary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.sheen} pointerEvents="none" />
                <Icon size={23} color="#fff" strokeWidth={2.5} />
              </View>
            ) : (
              <View
                style={[
                  styles.key,
                  { backgroundColor: theme.surface, borderBottomColor: theme.border },
                ]}
              >
                <View style={styles.sheenSoft} pointerEvents="none" />
                <Icon size={22} color={theme.textMuted} strokeWidth={2} />
              </View>
            )}
            <Text
              style={[styles.label, selected && styles.labelActive, { color }]}
              numberOfLines={1}
            >
              {t(tab.label)}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 2,
    paddingTop: 8,
    marginTop: 10,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  barLand: { paddingTop: 4, borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  tabLand: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  key: {
    width: 58,
    height: 42,
    borderRadius: 15,
    borderBottomWidth: 4,
    borderBottomColor: 'rgba(0,0,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  keyActive: {
    borderBottomColor: Brand.primaryDark,
    shadowColor: Brand.primary,
    shadowOpacity: 0.55,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '48%',
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  sheenSoft: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  label: { ...Typography.caption, fontSize: 11 },
  labelActive: { fontFamily: Typography.subheading.fontFamily },
});
