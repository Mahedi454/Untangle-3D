import { create } from 'zustand';
import { isBackendConfigured, supabase } from '../api/supabase';

export type AuthStatus = 'unknown' | 'signedOut' | 'signedIn';

interface AuthState {
  status: AuthStatus;
  email: string | null;
  /** Starts listening to Supabase auth changes. Safe to call more than once. */
  init: () => Promise<void>;
}

let listening = false;

export const useAuthStore = create<AuthState>((set) => ({
  // Without a backend nobody can sign in, so the app treats the player as "signed in" locally.
  status: isBackendConfigured ? 'unknown' : 'signedIn',
  email: null,
  init: async () => {
    if (!supabase || listening) return;
    listening = true;
    try {
      const { data } = await supabase.auth.getSession();
      set({
        status: data.session ? 'signedIn' : 'signedOut',
        email: data.session?.user.email ?? null,
      });
    } catch {
      set({ status: 'signedOut', email: null });
    }
    supabase.auth.onAuthStateChange((_event, session) => {
      set({ status: session ? 'signedIn' : 'signedOut', email: session?.user.email ?? null });
    });
  },
}));
