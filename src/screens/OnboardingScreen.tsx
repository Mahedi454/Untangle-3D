import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState, type ReactNode } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { CustomButton } from '../components/common/CustomButton';
import { Logo } from '../components/common/Logo';
import { IslandArt, PodiumArt } from '../components/common/OnboardingArt';
import { UntangleAnimation } from '../components/common/UntangleAnimation';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import type { TranslationKey } from '../constants/i18n';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { isBackendConfigured } from '../api/supabase';
import { nextRoute } from '../services/startRoute';
import { useAuthStore } from '../store/authStore';
import { useProgressStore } from '../store/progressStore';

const ART = 190;

const SLIDES: {
  title: TranslationKey;
  body: TranslationKey;
  colors: readonly [string, string];
  art: () => ReactNode;
}[] = [
  {
    title: 'ob1Title',
    body: 'ob1Body',
    colors: ['#251B66', '#1B2A66'],
    art: () => <UntangleAnimation size={ART} delay={600} />,
  },
  {
    title: 'ob2Title',
    body: 'ob2Body',
    colors: ['#1B3A66', '#1B5266'],
    art: () => <IslandArt size={ART} />,
  },
  {
    title: 'ob3Title',
    body: 'ob3Body',
    colors: ['#4A1B66', '#251B66'],
    art: () => <PodiumArt size={ART} />,
  },
];

export default function OnboardingScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const { width: winWidth, height } = useWindowDimensions();
  const landscape = winWidth > height;
  const width = Math.min(winWidth, 860);
  const setOnboardingDone = useProgressStore((s) => s.setOnboardingDone);
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList>(null);
  const last = index === SLIDES.length - 1;

  const finish = () => {
    setOnboardingDone();
    router.replace(
      nextRoute({
        onboardingDone: true,
        backendConfigured: isBackendConfigured,
        signedIn: useAuthStore.getState().status === 'signedIn',
        usernameLocked: useProgressStore.getState().usernameLocked,
      }),
    );
  };

  const onViewable = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const first = viewableItems[0];
    if (first?.index != null) setIndex(first.index);
  }).current;

  return (
    <Screen>
      {landscape ? null : (
        <View style={styles.logo}>
          <Logo compact />
        </View>
      )}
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
          return (
            <View style={[styles.slide, landscape && styles.slideLand, { width: width - 32 }]}>
              <Animated.View
                entering={FadeInDown.duration(500)}
                style={[styles.hero, landscape && styles.heroLand]}
              >
                <LinearGradient
                  colors={[item.colors[0], item.colors[1]]}
                  style={StyleSheet.absoluteFill}
                />
                {item.art()}
              </Animated.View>
              <View style={landscape ? styles.textLand : styles.textCol}>
                <Text style={[styles.title, { color: theme.text }]}>{t(item.title)}</Text>
                <Text style={[styles.body, { color: theme.textMuted }]}>{t(item.body)}</Text>
              </View>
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
      <View style={[styles.buttons, landscape && styles.buttonsLand]}>
        {last ? (
          <CustomButton
            label={t('getStarted')}
            variant="success"
            size="lg"
            fullWidth
            style={landscape ? styles.btnLand : undefined}
            onPress={finish}
          />
        ) : (
          <>
            <CustomButton
              label={t('continue')}
              variant="primary"
              size="lg"
              fullWidth
              style={landscape ? styles.btnLand : undefined}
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
    width: 250,
    height: 250,
    overflow: 'hidden',
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  slideLand: { flexDirection: 'row', gap: 28 },
  heroLand: { transform: [{ scale: 0.8 }], margin: -25 },
  textCol: { gap: 18, alignItems: 'center' },
  textLand: { flex: 1, gap: 10 },
  title: { ...Typography.title, textAlign: 'center' },
  body: { ...Typography.subheading, textAlign: 'center', lineHeight: 24 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 12 },
  dot: { height: 10, borderRadius: 5 },
  buttons: { gap: 6, paddingBottom: 8 },
  btnLand: { flex: 1, maxWidth: 320 },
  buttonsLand: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12 },
});
