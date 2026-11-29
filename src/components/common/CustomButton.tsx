import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Brand } from '../../constants/colors';
import { Radius } from '../../constants/spacing';
import { Typography } from '../../constants/typography';
import { useSound } from '../../hooks/useSound';
import { PressableScale } from './PressableScale';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'accent' | 'ghost';

const PALETTE: Record<
  Exclude<ButtonVariant, 'ghost'>,
  { top: string; bottom: string; lip: string; text: string }
> = {
  primary: { top: Brand.primaryLight, bottom: Brand.primary, lip: Brand.primaryDark, text: '#fff' },
  secondary: { top: '#F59BC5', bottom: Brand.secondary, lip: Brand.secondaryDark, text: '#fff' },
  success: { top: '#4FD5BB', bottom: Brand.success, lip: Brand.successDark, text: '#fff' },
  danger: { top: '#FF7D97', bottom: Brand.danger, lip: Brand.dangerDark, text: '#fff' },
  accent: { top: '#FFE08F', bottom: Brand.accent, lip: Brand.accentDark, text: '#4A3600' },
};

interface Props {
  label?: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Text colour for the ghost variant. */
  ghostColor?: string;
  accessibilityLabel?: string;
}

const HEIGHT = { sm: 40, md: 52, lg: 62 } as const;
const LIP = 5;

/** Glossy, 3D-style rounded button with press feedback and click sound. */
export function CustomButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled,
  loading,
  fullWidth,
  style,
  ghostColor = Brand.primary,
  accessibilityLabel,
}: Props) {
  const { click } = useSound();
  const handle = () => {
    if (disabled || loading) return;
    click();
    onPress();
  };

  if (variant === 'ghost') {
    return (
      <PressableScale
        onPress={handle}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        style={[
          styles.ghost,
          { height: HEIGHT[size] },
          fullWidth && styles.full,
          disabled && styles.disabled,
          style,
        ]}
      >
        {icon}
        {label ? (
          <Text style={[styles.label, { color: ghostColor, fontSize: size === 'sm' ? 15 : 17 }]}>
            {label}
          </Text>
        ) : null}
      </PressableScale>
    );
  }

  const c = PALETTE[variant];
  return (
    <PressableScale
      onPress={handle}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={[fullWidth && styles.full, disabled && styles.disabled, style]}
    >
      <View style={[styles.lip, { backgroundColor: c.lip, borderRadius: Radius.lg }]}>
        <LinearGradient
          colors={[c.top, c.bottom]}
          style={[styles.face, { height: HEIGHT[size], marginBottom: LIP }]}
        >
          <View style={styles.gloss} pointerEvents="none" />
          {loading ? (
            <ActivityIndicator color={c.text} />
          ) : (
            <>
              {icon}
              {label ? (
                <Text
                  style={[
                    styles.label,
                    { color: c.text, fontSize: size === 'sm' ? 15 : size === 'lg' ? 21 : 18 },
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              ) : null}
            </>
          )}
        </LinearGradient>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  full: { alignSelf: 'stretch' },
  disabled: { opacity: 0.5 },
  lip: {
    shadowColor: '#2A2352',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  face: {
    borderRadius: Radius.lg,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  gloss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '48%',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  label: { ...Typography.button },
  ghost: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: Radius.lg,
  },
});
