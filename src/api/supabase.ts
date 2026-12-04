import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';
import { createTimeoutFetch } from './network';

/** Strips quotes/spaces and any path (e.g. "/rest/v1/" or a trailing "/") from the project URL. */
export function normalizeSupabaseUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/^["']|["']$/g, '');
  try {
    const { origin } = new URL(cleaned);
    return origin === 'null' ? undefined : origin;
  } catch {
    return undefined;
  }
}

const url = normalizeSupabaseUrl(process.env.EXPO_PUBLIC_SUPABASE_URL);
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim().replace(/^["']|["']$/g, '');

/**
 * False when no Supabase project is configured. The game then runs fully offline and the
 * sign-in requirement is skipped (development convenience).
 */
export const isBackendConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
        // every request, including auth, gives up after REQUEST_TIMEOUT_MS instead of hanging
        global: { fetch: createTimeoutFetch() },
      })
    : null;

/**
 * Returns the id of the signed-in user, or null if signed out, offline-unconfigured
 * or unreachable. Players sign in with an email code; there is no anonymous account.
 */
export async function ensureSession(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
  } catch (error) {
    console.warn('[supabase] session error', error);
    return null;
  }
}
