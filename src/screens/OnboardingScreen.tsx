import { useRouter } from 'expo-router';
import { Layers, Lightbulb, Move } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { CustomButton } from '../components/common/CustomButton';
import { Logo } from '../components/common/Logo';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import type { TranslationKey } from '../constants/i18n';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useProgressStore } from '../store/progressStore';

const SLIDES: { title: TranslationKey; body: TranslationKey; color: string; icon: typeof Move }[] =
  [
    { title: 'ob1Title', body: 'ob1Body', color: Brand.primary, icon: Move },
    { title: 'ob2Title', body: 'ob2Body', color: Brand.secondary, icon: Lightbulb },
    { title: 'ob3Title', body: 'ob3Body', color: Brand.success, icon: Layers },
  ];

export default function OnboardingScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const setOnboardingDone = useProgressStore((s) => s.setOnboardingDone);
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList>(null);
  const last = index === SLIDES.length - 1;

  const finish = () => {
    setOnboardingDone();
    router.replace(useProgressStore.getState().usernameLocked ? '/home' : '/username');
  };

  const onViewable = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const first = viewableItems[0];
    if (first?.index != null) setIndex(first.index);
  }).current;

  return (
    <Screen>
      <View style={styles.logo}>
        <Logo compact />
      </View>
      <FlatList
        ref={list}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s.title}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 60 }}
        getItemLayout={(_, i) => ({ length: width - 32, offset: (width - 32) * i, index: i })}
        renderItem={({ item }) => {
          const Icon = item.icon;
          return (
            <View style={[styles.slide, { width: width - 32 }]}>
              <Animated.View
                entering={FadeInDown.duration(500)}
                style={[styles.hero, { backgroundColor: item.color }]}
              >
                <Icon size={72} color="#fff" />
              </Animated.View>
              <Text style={[styles.title, { color: theme.text }]}>{t(item.title)}</Text>
              <Text style={[styles.body, { color: theme.textMuted }]}>{t(item.body)}</Text>
            </View>
          );
        }}
      />
      <View style={styles.dots}>
        {SLIDES.map((s, i) => (
          <View
            key={s.title}
            style={[
              styles.dot,
              {
                backgroundColor: i === index ? Brand.primary : theme.boardGrid,
                width: i === index ? 26 : 10,
              },
            ]}
          />
        ))}
      </View>
      <View style={styles.buttons}>
        {last ? (
          <CustomButton
            label={t('getStarted')}
            variant="success"
            size="lg"
            fullWidth
            onPress={finish}
          />
        ) : (
          <>
            <CustomButton
              label={t('continue')}
              variant="primary"
              size="lg"
              fullWidth
              onPress={() => list.current?.scrollToIndex({ index: index + 1, animated: true })}
            />
            <CustomButton
              label={t('skip')}
              variant="ghost"
              ghostColor={theme.textMuted}
              onPress={finish}
            />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { alignItems: 'center', paddingTop: 12 },
  slide: { alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 12 },
  hero: {
    width: 170,
    height: 170,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  title: { ...Typography.title, textAlign: 'center' },
  body: { ...Typography.subheading, fontWeight: '500', textAlign: 'center', lineHeight: 24 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 12 },
  dot: { height: 10, borderRadius: 5 },
  buttons: { gap: 6, paddingBottom: 8 },
});
