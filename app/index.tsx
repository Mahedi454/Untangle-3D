import { Redirect } from 'expo-router';
import { LoadingScreen } from '../src/components/common/LoadingScreen';
import { useProgressStore } from '../src/store/progressStore';
import { useSettingsStore } from '../src/store/settingsStore';

/** Entry gate: waits for saved data, then routes to onboarding (first launch) or home. */
export default function Index() {
  const settingsReady = useSettingsStore((s) => s.hydrated);
  const progressReady = useProgressStore((s) => s.hydrated);
  const onboardingDone = useProgressStore((s) => s.onboardingDone);

  if (!settingsReady || !progressReady) return <LoadingScreen />;
  return <Redirect href={onboardingDone ? '/home' : '/onboarding'} />;
}
