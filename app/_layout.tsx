import { Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import {
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { Stack } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AchievementToast } from '../src/components/layout/AchievementToast';
import { useBackgroundMusic } from '../src/hooks/useSound';
import { startCloudSync } from '../src/services/cloudSync';
import { analyticsService } from '../src/services/analyticsService';
import { useAuthStore } from '../src/store/authStore';
import { useProgressStore } from '../src/store/progressStore';
import { useSettingsStore } from '../src/store/settingsStore';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const hydrateSettings = useSettingsStore((s) => s.hydrate);
  const hydrateProgress = useProgressStore((s) => s.hydrate);
  const settingsReady = useSettingsStore((s) => s.hydrated);
  const progressReady = useProgressStore((s) => s.hydrated);
  const [fontsLoaded, fontError] = useFonts({
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  // If a font fails to load we still start (system font fallback) instead of hanging.
  const ready = settingsReady && progressReady && (fontsLoaded || !!fontError);

  useEffect(() => {
    void Promise.all([hydrateSettings(), hydrateProgress(), useAuthStore.getState().init()]).then(
      () => {
        analyticsService.track('app_open');
        void startCloudSync();
      },
    );
  }, [hydrateSettings, hydrateProgress]);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  useBackgroundMusic();

  // The app is portrait; only the Kingdom screen switches to landscape while it is open.
  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(
      () => undefined,
    );
  }, []);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade_from_bottom',
            contentStyle: { backgroundColor: '#10152B' },
          }}
        >
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="login" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="home" options={{ animation: 'fade' }} />
          <Stack.Screen name="modes" options={{ animation: 'fade' }} />
          <Stack.Screen name="achievements" options={{ animation: 'fade' }} />
          <Stack.Screen name="kingdom" options={{ animation: 'fade' }} />
          <Stack.Screen name="compete" options={{ animation: 'fade' }} />
          <Stack.Screen name="profile" options={{ animation: 'fade' }} />
          <Stack.Screen name="missions" options={{ animation: 'slide_from_right' }} />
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
