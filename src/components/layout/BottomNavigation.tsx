import { useRouter, type Href } from 'expo-router';
import { Castle, Gamepad2, Home, Swords, User } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand } from '../../constants/colors';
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

export function BottomNavigation({ active }: { active: NavTab }) {
  const theme = useTheme();
  const t = useT();
  const router = useRouter();
  const { click } = useSound();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.surfaceStrong,
          borderColor: theme.border,
          shadowColor: theme.shadow,
          marginBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {TABS.map((tab) => {
        const selected = tab.id === active;
        const Icon = tab.icon;
        return (
          <PressableScale
            key={tab.id}
            style={styles.tab}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={t(tab.label)}
            onPress={() => {
              if (selected) return;
              click();
              router.replace(tab.href);
            }}
          >
            <View style={[styles.iconWrap, selected && { backgroundColor: Brand.primary }]}>
              <Icon
                size={22}
                color={selected ? '#fff' : theme.textMuted}
                strokeWidth={selected ? 2.6 : 2}
              />
            </View>
            <Text
              style={[styles.label, { color: selected ? Brand.primary : theme.textMuted }]}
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
    borderRadius: 26,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginHorizontal: 12,
    marginTop: 10,
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  iconWrap: {
    width: 44,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { ...Typography.caption, fontSize: 11 },
});
