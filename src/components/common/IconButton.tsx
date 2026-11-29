import type { ReactNode } from 'react';
import { Fonts } from '../../constants/typography';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Brand } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { useTheme } from '../../hooks/useGame';
import { useSound } from '../../hooks/useSound';
import { PressableScale } from './PressableScale';

interface Props {
  icon: (color: string) => ReactNode;
  onPress: () => void;
  label: string;
  disabled?: boolean;
  active?: boolean;
  /** Small number / text badge in the top-right corner. */
  badge?: string | number;
  size?: number;
  caption?: string;
  style?: StyleProp<ViewStyle>;
  silent?: boolean;
}

/** Round glossy icon button used in the game HUD. */
export function IconButton({
  icon,
  onPress,
  label,
  disabled,
  active,
  badge,
  size = 52,
  caption,
  style,
  silent,
}: Props) {
  const theme = useTheme();
  const { click } = useSound();
  const color = active ? '#fff' : theme.text;
  return (
    <View style={[styles.wrap, style]}>
      <PressableScale
        onPress={() => {
          if (disabled) return;
          if (!silent) click();
          onPress();
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled }}
        style={[
          styles.btn,
          {
            width: size,
            height: size,
            borderRadius: size * 0.36,
            backgroundColor: active ? Brand.primary : theme.surfaceStrong,
            borderColor: active ? Brand.primaryDark : theme.border,
            shadowColor: theme.shadow,
            opacity: disabled ? 0.45 : 1,
          },
        ]}
      >
        {icon(color)}
        {badge !== undefined ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </PressableScale>
      {caption ? <Text style={[styles.caption, { color: theme.textMuted }]}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4 },
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderBottomWidth: 4,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 5,
    backgroundColor: Brand.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  badgeText: { color: '#fff', fontSize: 11, fontFamily: Fonts.headingExtra },
  caption: { ...Typography.caption },
});
