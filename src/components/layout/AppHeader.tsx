import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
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
}

export function AppHeader({ title, showBack = true, onBack, right }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const { click } = useSound();
  const back = () => {
    click();
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace('/home');
  };
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {showBack ? (
          <PressableScale
            onPress={back}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={[
              styles.back,
              { backgroundColor: theme.surfaceStrong, borderColor: theme.border },
            ]}
          >
            <ChevronLeft color={theme.text} size={26} />
          </PressableScale>
        ) : null}
      </View>
      <Text
        style={[styles.title, { color: theme.text }]}
        numberOfLines={1}
        accessibilityRole="header"
      >
        {title}
      </Text>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, minHeight: 56 },
  side: { width: 96, justifyContent: 'center' },
  right: { alignItems: 'flex-end' },
  title: { ...Typography.heading, flex: 1, textAlign: 'center' },
  back: {
    width: 44,
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
