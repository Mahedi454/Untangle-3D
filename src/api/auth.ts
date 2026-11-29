import { supabase } from './supabase';

export type AuthError =
  'invalid_email' | 'invalid_code' | 'rate_limit' | 'network' | 'unavailable' | 'failed';

export type AuthResult = { ok: true } | { ok: false; error: AuthError };

export const OTP_LENGTH = 6;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(value));
}

export function isValidCode(value: string): boolean {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(value);
}

interface SupabaseLikeError {
  status?: number;
  code?: string;
  name?: string;
  message?: string;
}

/** Maps a Supabase auth error to a small set of codes the UI can translate. Pure. */
export function mapAuthError(e: SupabaseLikeError, context: 'send' | 'verify'): AuthError {
  if (
    e.status === 429 ||
    e.code === 'over_email_send_rate_limit' ||
    e.code === 'over_request_rate_limit'
  ) {
    return 'rate_limit';
  }
  if (
    e.name === 'AuthRetryableFetchError' ||
    e.status === 0 ||
    e.status === 502 ||
    e.status === 503
  ) {
    return 'network';
  }
  if (
    context === 'verify' &&
    (e.status === 400 || e.status === 401 || e.status === 403 || e.status === 422)
  ) {
    return 'invalid_code';
  }
  if (context === 'send' && e.code === 'email_address_invalid') return 'invalid_email';
  return 'failed';
}

/** Sends a one-time 6-digit code to the email address (creates the account on first use). */
export async function requestEmailCode(email: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, error: 'unavailable' };
  if (!isValidEmail(email)) return { ok: false, error: 'invalid_email' };
  try {
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizeEmail(email),
      options: { shouldCreateUser: true },
    });
    if (error) return { ok: false, error: mapAuthError(error, 'send') };
    return { ok: true };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Verifies the 6-digit code and starts the session. */
export async function verifyEmailCode(email: string, code: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, error: 'unavailable' };
  if (!isValidCode(code)) return { ok: false, error: 'invalid_code' };
  try {
    const { error } = await supabase.auth.verifyOtp({
      email: normalizeEmail(email),
      token: code,
      type: 'email',
    });
    if (error) return { ok: false, error: mapAuthError(error, 'verify') };
    return { ok: true };
  } catch {
    return { ok: false, error: 'network' };
  }
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch (error) {
    console.warn('[auth] sign out failed', error);
  }
}
