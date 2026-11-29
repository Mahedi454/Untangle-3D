import {
  isValidCode,
  isValidEmail,
  mapAuthError,
  normalizeEmail,
  requestEmailCode,
  verifyEmailCode,
} from '../src/api/auth';
import { normalizeSupabaseUrl } from '../src/api/supabase';
import { nextRoute } from '../src/services/startRoute';

describe('email validation', () => {
  it('accepts normal addresses and trims/lowercases them', () => {
    expect(isValidEmail('Player@Example.com')).toBe(true);
    expect(isValidEmail('  me@mail.co  ')).toBe(true);
    expect(normalizeEmail('  Me@Mail.CO ')).toBe('me@mail.co');
  });

  it('rejects malformed addresses', () => {
    for (const bad of ['', 'abc', 'a@b', 'a@b.', '@b.com', 'a b@c.com']) {
      expect(isValidEmail(bad)).toBe(false);
    }
  });
});

describe('code validation', () => {
  it('requires exactly 6 digits', () => {
    expect(isValidCode('123456')).toBe(true);
    expect(isValidCode('12345')).toBe(false);
    expect(isValidCode('1234567')).toBe(false);
    expect(isValidCode('12a456')).toBe(false);
  });
});

describe('mapAuthError', () => {
  it('maps rate limits and network failures', () => {
    expect(mapAuthError({ status: 429 }, 'send')).toBe('rate_limit');
    expect(mapAuthError({ code: 'over_email_send_rate_limit' }, 'send')).toBe('rate_limit');
    expect(mapAuthError({ name: 'AuthRetryableFetchError' }, 'verify')).toBe('network');
  });

  it('treats a rejected verification as a wrong/expired code', () => {
    expect(mapAuthError({ status: 403, code: 'otp_expired' }, 'verify')).toBe('invalid_code');
    expect(mapAuthError({ status: 400 }, 'verify')).toBe('invalid_code');
  });

  it('falls back to a generic failure', () => {
    expect(mapAuthError({ status: 500 }, 'send')).toBe('failed');
  });
});

describe('without a backend', () => {
  it('reports the service as unavailable', async () => {
    expect(await requestEmailCode('me@mail.co')).toEqual({ ok: false, error: 'unavailable' });
    expect(await verifyEmailCode('me@mail.co', '123456')).toEqual({
      ok: false,
      error: 'unavailable',
    });
  });
});

describe('nextRoute', () => {
  const base = {
    onboardingDone: true,
    backendConfigured: true,
    signedIn: true,
    usernameLocked: true,
  };

  it('shows onboarding first', () => {
    expect(nextRoute({ ...base, onboardingDone: false, signedIn: false })).toBe('/onboarding');
  });

  it('requires sign-in when online services are configured', () => {
    expect(nextRoute({ ...base, signedIn: false })).toBe('/login');
    expect(nextRoute({ ...base, signedIn: false, usernameLocked: false })).toBe('/login');
  });

  it('then asks for a username, then goes home', () => {
    expect(nextRoute({ ...base, usernameLocked: false })).toBe('/username');
    expect(nextRoute(base)).toBe('/home');
  });

  it('skips sign-in when no backend is configured (offline development)', () => {
    expect(nextRoute({ ...base, backendConfigured: false, signedIn: false })).toBe('/home');
  });
});

describe('normalizeSupabaseUrl', () => {
  it('removes trailing slashes, paths and quotes', () => {
    expect(normalizeSupabaseUrl('https://abc.supabase.co/')).toBe('https://abc.supabase.co');
    expect(normalizeSupabaseUrl('https://abc.supabase.co/rest/v1/')).toBe(
      'https://abc.supabase.co',
    );
    expect(normalizeSupabaseUrl('  "https://abc.supabase.co"  ')).toBe('https://abc.supabase.co');
  });
  it('rejects garbage', () => {
    expect(normalizeSupabaseUrl('')).toBeUndefined();
    expect(normalizeSupabaseUrl('not a url')).toBeUndefined();
  });
});
