import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AchievementToast } from '../src/components/layout/AchievementToast';
import { useBackgroundMusic } from '../src/hooks/useSound';
import { analyticsService } from '../src/services/analyticsService';
import { useProgressStore } from '../src/store/progressStore';
import { useSettingsStore } from '../src/store/settingsStore';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const hydrateSettings = useSettingsStore((s) => s.hydrate);
  const hydrateProgress = useProgressStore((s) => s.hydrate);
  const settingsReady = useSettingsStore((s) => s.hydrated);
  const progressReady = useProgressStore((s) => s.hydrated);
  const ready = settingsReady && progressReady;

  useEffect(() => {
    void Promise.all([hydrateSettings(), hydrateProgress()]).then(() => {
      analyticsService.track('app_open');
    });
  }, [hydrateSettings, hydrateProgress]);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  useBackgroundMusic();

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade_from_bottom',
            contentStyle: { backgroundColor: '#17152B' },
          }}
        >
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="home" options={{ animation: 'fade' }} />
          <Stack.Screen name="modes" options={{ animation: 'fade' }} />
          <Stack.Screen name="achievements" options={{ animation: 'fade' }} />
          <Stack.Screen name="statistics" options={{ animation: 'fade' }} />
          <Stack.Screen name="settings" options={{ animation: 'fade' }} />
          <Stack.Screen name="levels" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen
            name="game/[mode]"
            options={{ animation: 'slide_from_right', gestureEnabled: false }}
          />
        </Stack>
        <AchievementToast />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
