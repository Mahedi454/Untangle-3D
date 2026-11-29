import { Redirect } from 'expo-router';
import { LoadingScreen } from '../src/components/common/LoadingScreen';
import { useProgressStore } from '../src/store/progressStore';
import { useSettingsStore } from '../src/store/settingsStore';

/** Entry gate: waits for saved data, then routes to onboarding (first launch) or home. */
export default function Index() {
  const settingsReady = useSettingsStore((s) => s.hydrated);
  const progressReady = useProgressStore((s) => s.hydrated);
  const onboardingDone = useProgressStore((s) => s.onboardingDone);
  const usernameLocked = useProgressStore((s) => s.usernameLocked);

  if (!settingsReady || !progressReady) return <LoadingScreen />;
  if (!onboardingDone) return <Redirect href="/onboarding" />;
  return <Redirect href={usernameLocked ? '/home' : '/username'} />;
}
