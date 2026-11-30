import { useRouter } from 'expo-router';
import { ChevronLeft, Home } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Typography } from '../../constants/typography';
import { useTheme } from '../../hooks/useGame';
import { useSound } from '../../hooks/useSound';
import { PressableScale } from '../common/PressableScale';

interface Props {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: ReactNode;
  /** Shows a button that jumps straight to the home screen (default: on whenever back is shown). */
  showHome?: boolean;
}

export function AppHeader({ title, showBack = true, onBack, right, showHome = showBack }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const { click } = useSound();
  const back = () => {
    click();
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace('/home');
  };
  const goHome = () => {
    click();
    router.dismissTo('/home');
  };
  const roundBtn = [
    styles.back,
    { backgroundColor: theme.surfaceStrong, borderColor: theme.border, shadowColor: theme.shadow },
  ];
  return (
    <View style={styles.row}>
      <View style={styles.left}>
        {showBack ? (
          <PressableScale
            onPress={back}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={roundBtn}
          >
            <ChevronLeft color={theme.text} size={24} />
          </PressableScale>
        ) : null}
      </View>
      <Text
        style={[styles.title, { color: theme.text }, !showBack && styles.titleLeft]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        accessibilityRole="header"
      >
        {title}
      </Text>
      <View style={styles.rightGroup}>
        {right}
        {showHome ? (
          <PressableScale
            onPress={goHome}
            accessibilityRole="button"
            accessibilityLabel="Home"
            style={roundBtn}
          >
            <Home color={theme.text} size={20} />
          </PressableScale>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, minHeight: 56, gap: 8 },
  left: { minWidth: 0, flexDirection: 'row', alignItems: 'center' },
  rightGroup: {
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  title: { ...Typography.heading, flex: 1, textAlign: 'center' },
  titleLeft: { textAlign: 'left', fontSize: 26 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
});
