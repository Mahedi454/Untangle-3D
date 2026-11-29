import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { SplashView } from '../src/components/common/SplashView';
import { isBackendConfigured } from '../src/api/supabase';
import { nextRoute } from '../src/services/startRoute';
import { useAuthStore } from '../src/store/authStore';
import { useSyncStatus } from '../src/services/cloudSync';
import { useProgressStore } from '../src/store/progressStore';
import { useSettingsStore } from '../src/store/settingsStore';

/** Minimum time the animated splash stays visible so the untangling animation can play. */
const MIN_SPLASH_MS = 2000;

/** Entry gate: shows the splash, then routes to onboarding, username creation or home. */
export default function Index() {
  const settingsReady = useSettingsStore((s) => s.hydrated);
  const progressReady = useProgressStore((s) => s.hydrated);
  const onboardingDone = useProgressStore((s) => s.onboardingDone);
  const usernameLocked = useProgressStore((s) => s.usernameLocked);
  const authStatus = useAuthStore((s) => s.status);
  const syncDone = useSyncStatus((s) => s.done);
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setMinElapsed(true), MIN_SPLASH_MS);
    return () => clearTimeout(id);
  }, []);

  if (!settingsReady || !progressReady || !minElapsed || !syncDone || authStatus === 'unknown')
    return <SplashView />;
  return (
    <Redirect
      href={nextRoute({
        onboardingDone,
        backendConfigured: isBackendConfigured,
        signedIn: authStatus === 'signedIn',
        usernameLocked,
      })}
    />
  );
}
