export type StartRoute = '/onboarding' | '/login' | '/username' | '/home';

interface RouteInput {
  onboardingDone: boolean;
  /** True when a Supabase project is configured (email sign-in is then required). */
  backendConfigured: boolean;
  signedIn: boolean;
  usernameLocked: boolean;
}

/**
 * Where the player goes after the splash / onboarding / sign-in.
 * Order: onboarding -> email-code sign-in (when online services are configured) -> username -> home.
 */
export function nextRoute(i: RouteInput): StartRoute {
  if (!i.onboardingDone) return '/onboarding';
  if (i.backendConfigured && !i.signedIn) return '/login';
  if (!i.usernameLocked) return '/username';
  return '/home';
}
